import { createHash } from 'crypto'
import type { Endpoint, PayloadRequest, Where } from 'payload'
import type { z } from 'zod'
import { createRateLimiter } from '../lib/rate-limit'
import type { BoardComment } from '../payload-types'
import { identify, loadHashes, type Caller } from './auth'
import { boardInput, entryInput, replyInput, undoInput, type BoardData } from './input'

// /api/board/…: the only way into the boards from outside the dashboard. Every answer without a valid key for
// that board is the same 404, so a visitor cannot tell which boards exist.

const ALLOWED_ORIGINS = ['https://mattam-os.com', 'https://preview.mattam-os.com']
const ENTRY_BYTES = 32 * 1024
const BOARD_BYTES = 3 * 1024 * 1024
const MINUTE = 60_000

const allRequests = createRateLimiter({ max: 180, windowMs: MINUTE })
const wrongKeys = createRateLimiter({ max: 20, windowMs: MINUTE })
const writes = createRateLimiter({ max: 40, windowMs: MINUTE })

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
const notFound = () => new HttpError(404, 'Not found')

/** The body as JSON in the wanted shape, without ever holding more than `max` bytes. */
async function readJson<T extends z.ZodTypeAny>(req: PayloadRequest, schema: T, max: number): Promise<z.output<T>> {
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of (req.body ?? []) as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength
    if (size > max) throw new HttpError(413, 'Too large')
    chunks.push(chunk)
  }
  let value: unknown
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Not valid JSON')
  }
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const { path, message } = result.error.issues[0]
  throw new HttpError(400, `${path.join('.') || 'body'}: ${message}`)
}

export function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST',
    'Access-Control-Max-Age': '600',
  }
}

const headersFor = (req: PayloadRequest) => ({
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin, Authorization',
  ...corsHeaders(req.headers.get('origin')),
})

type Handler = (req: PayloadRequest, caller: Caller, slug: string) => Promise<unknown>

function endpoint(method: Endpoint['method'], path: string, role: 'any' | Caller['role'], handler: Handler): Endpoint {
  return {
    path,
    method,
    handler: async (req) => {
      const headers = headersFor(req)
      try {
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
        if (!allRequests(ip)) throw new HttpError(429, 'Too many requests')

        const slug = String(req.routeParams?.slug ?? '')
        const caller = identify(req.headers.get('authorization'), loadHashes())
        const allowed = caller && (role === 'any' || caller.role === role) && (caller.role === 'agent' || caller.board === slug)
        if (!allowed) throw wrongKeys(ip) ? notFound() : new HttpError(429, 'Too many requests')
        if (method !== 'get' && caller.role === 'owner' && !writes(ip)) throw new HttpError(429, 'Too many requests')

        return Response.json(await handler(req, caller, slug), { headers })
      } catch (err) {
        if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status, headers })
        req.payload.logger.error({ err, msg: 'Board: the request failed' })
        return Response.json({ error: 'Server error' }, { status: 500, headers })
      }
    },
  }
}

async function findBoard(req: PayloadRequest, slug: string) {
  const { docs } = await req.payload.find({ collection: 'boards', where: { slug: { equals: slug } }, limit: 1, depth: 0, req })
  return docs[0]
}

async function findEntry(req: PayloadRequest, where: Where) {
  const { docs } = await req.payload.find({ collection: 'board-comments', where, limit: 1, depth: 0, req })
  return docs[0]
}

const publicEntry = ({ id, item, itemStatus, type, text, author, status, reply, undone, createdAt, updatedAt }: BoardComment) => ({
  id,
  n: item,
  at: itemStatus ?? '',
  type,
  text: text ?? '',
  author,
  status,
  reply: reply ?? '',
  undone: Boolean(undone),
  createdAt,
  updatedAt,
})

const readBoard = endpoint('get', '/board/:slug', 'any', async (req, _caller, slug) => {
  const [board, comments] = await Promise.all([
    findBoard(req, slug),
    req.payload.find({ collection: 'board-comments', where: { board: { equals: slug } }, sort: '-createdAt', limit: 1000, depth: 0, req }),
  ])
  if (!board) throw notFound()
  const body = { board: { title: board.title, data: board.data }, comments: comments.docs.map(publicEntry).reverse() }
  // The page asks again every minute: it sends the version it has and gets a short answer when nothing changed.
  const version = createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16)
  return req.searchParams.get('v') === version ? { version, unchanged: true } : { version, ...body }
})

const addEntry = endpoint('post', '/board/:slug', 'owner', async (req, caller, slug) => {
  const input = await readJson(req, entryInput, ENTRY_BYTES)
  const entryKey = `${slug}:${input.id}`
  const saved = await findEntry(req, { entryKey: { equals: entryKey } })
  if (saved) return { comment: publicEntry(saved) }

  const board = await findBoard(req, slug)
  const item = (board?.data as BoardData | undefined)?.ideas.find(({ n }) => n === input.n)
  if (!item || caller.role !== 'owner') throw notFound()
  try {
    const doc = await req.payload.create({
      collection: 'board-comments',
      data: { board: slug, item: input.n, itemStatus: item.s, type: input.type, text: input.text, author: caller.author, status: 'new', undone: false, entryKey },
      depth: 0,
    })
    return { comment: publicEntry(doc) }
  } catch (err) {
    // The same entry arrived twice at once: the other request saved it.
    const other = await findEntry(req, { entryKey: { equals: entryKey } })
    if (other) return { comment: publicEntry(other) }
    throw err
  }
})

/** Takes back a decision or a "done" mark. It becomes new again, because the agent may have acted on it. */
const undoEntry = endpoint('post', '/board/:slug/undo', 'owner', async (req, _caller, slug) => {
  const { id } = await readJson(req, undoInput, ENTRY_BYTES)
  const entry = await findEntry(req, { and: [{ id: { equals: id } }, { board: { equals: slug } }, { type: { not_equals: 'comment' } }] })
  if (!entry) throw notFound()
  if (entry.undone) return { comment: publicEntry(entry) }
  const doc = await req.payload.update({ collection: 'board-comments', id, data: { undone: true, status: 'new' }, depth: 0 })
  return { comment: publicEntry(doc) }
})

/** Everything the agent has not finished yet, in all boards, oldest first. */
const listOpen = endpoint('get', '/board', 'agent', async (req) => {
  const { docs } = await req.payload.find({
    collection: 'board-comments',
    where: { status: { in: ['new', 'doing'] } },
    sort: 'createdAt',
    limit: 200,
    depth: 0,
    req,
  })
  return { comments: docs.map((doc) => ({ board: doc.board, ...publicEntry(doc) })) }
})

const saveBoard = endpoint('put', '/board/:slug', 'agent', async (req, _caller, slug) => {
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) throw notFound()
  const { title, data } = await readJson(req, boardInput, BOARD_BYTES)
  const board = await findBoard(req, slug)
  if (board) await req.payload.update({ collection: 'boards', id: board.id, data: { title, data }, depth: 0 })
  else await req.payload.create({ collection: 'boards', data: { slug, title, data }, depth: 0 })
  return { saved: true, items: data.ideas.length }
})

const replyToEntry = endpoint('patch', '/board/:slug', 'agent', async (req, _caller, slug) => {
  const { id, status, reply, undone } = await readJson(req, replyInput, ENTRY_BYTES)
  const entry = await findEntry(req, { and: [{ id: { equals: id } }, { board: { equals: slug } }] })
  if (!entry) throw notFound()
  if (undone !== undefined && undone !== Boolean(entry.undone)) throw new HttpError(409, 'The owner changed this entry. Read it again.')
  const doc = await req.payload.update({ collection: 'board-comments', id, data: { status, reply }, depth: 0 })
  return { comment: publicEntry(doc) }
})

const preflight = (path: string): Endpoint => ({
  path,
  method: 'options',
  handler: (req) => new Response(null, { status: 204, headers: headersFor(req) }),
})

export const boardEndpoints: Endpoint[] = [
  listOpen,
  readBoard,
  addEntry,
  undoEntry,
  saveBoard,
  replyToEntry,
  preflight('/board/:slug'),
  preflight('/board/:slug/undo'),
]
