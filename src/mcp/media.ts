import type { Endpoint, PayloadRequest, TypedUser } from 'payload'
import { z } from 'zod'
import { LOCALES } from '../i18n/locales'
import { ImageError, imageFromSource, readLimited, toImageFile, type ImageFile } from './image'
import { UPLOAD_LINK_MINUTES, createUploadToken, readUploadToken, type UploadGrant } from './upload-token'

type Alt = UploadGrant['alt']

/** The address the client used, so links work on every domain, on the trial host and locally. */
export function requestOrigin(req: PayloadRequest): string {
  const fallback = new URL(req.url ?? 'http://localhost:3000')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? fallback.host
  const protocol = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() ?? fallback.protocol.replace(':', '')
  return `${protocol}://${host}`
}

/** Creates a media document, or puts a new file (and any new alt text) on an existing one. */
async function saveImage(req: PayloadRequest, file: ImageFile, alt: Alt, id?: string) {
  const shared = { collection: 'media', file, req, user: req.user, overrideAccess: false } as const
  const first = LOCALES.find((locale) => alt[locale])
  if (!id && !alt.ar) throw new ImageError('alt (Arabic) is required for a new image.')

  const locale = first ?? 'ar'
  const data = { alt: alt[locale] }
  const doc = id
    ? await req.payload.update({ ...shared, id, locale, data: first ? data : {} })
    : await req.payload.create({ ...shared, locale, data: { alt: alt.ar ?? '' } })

  for (const other of LOCALES.filter((l) => l !== locale && alt[l])) {
    await req.payload.update({ collection: 'media', id: doc.id, locale: other, data: { alt: alt[other] }, req, user: req.user, overrideAccess: false })
  }
  const { filename, url, width, height, filesize, mimeType } = doc
  return { id: doc.id, filename, url: new URL(url ?? '', requestOrigin(req)).href, width, height, filesize, mimeType, alt }
}

const text = (value: string) => ({ content: [{ type: 'text' as const, text: value }] })

function describeError(req: PayloadRequest, err: unknown): string {
  if (err instanceof ImageError) return err.message
  req.payload.logger.error({ err, msg: 'MCP: the image was not saved' })
  // Payload's own errors (validation, not found, not allowed) are written for API clients.
  const status = (err as { status?: number })?.status
  return status && status < 500 && err instanceof Error ? err.message : 'The image could not be saved. See the server log.'
}

const altFields = {
  alt: z.string().trim().max(300).optional().describe('Arabic description of the image. Required for a new image.'),
  altEn: z.string().trim().max(300).optional().describe('English description of the image.'),
  altTr: z.string().trim().max(300).optional().describe('Turkish description of the image.'),
  id: z.string().optional().describe('Only to replace the file of an existing media document: its id. Every page that uses it shows the new image.'),
}
const toAlt = ({ alt, altEn, altTr }: { alt?: string; altEn?: string; altTr?: string }): Alt => ({ ar: alt || undefined, en: altEn || undefined, tr: altTr || undefined })

const uploadFields = {
  url: z.string().optional().describe('Public https:// link of the image. The server downloads it.'),
  base64: z.string().optional().describe('The image as base64, with or without a data: prefix. Only for very small images.'),
  filename: z.string().max(200).optional().describe('Short English file name, such as "clinic-app-cover".'),
  ...altFields,
}

export const uploadMediaTool = {
  name: 'uploadMedia',
  description:
    'Add an image to the media library from a public https link or from base64 (JPEG, PNG, WebP, GIF or AVIF, up to 25 MB), or replace the file of an existing one. Returns the media id to use in image fields such as coverImage. For a file on your own disk use createUploadLink instead.',
  parameters: uploadFields,
  handler: async (args: Record<string, unknown>, req: PayloadRequest) => {
    try {
      const input = z.object(uploadFields).parse(args)
      const media = await saveImage(req, await imageFromSource(input), toAlt(input), input.id)
      return text(JSON.stringify({ saved: true, media }))
    } catch (err) {
      return text(`Error: ${describeError(req, err)}`)
    }
  },
}

const linkFields = {
  filename: z.string().min(1).max(200).describe('Short English file name, such as "clinic-app-cover.png".'),
  ...altFields,
}

export const createUploadLinkTool = {
  name: 'createUploadLink',
  description: `Get a link to upload one image file from your own disk, up to 25 MB, without base64. Then run: curl -T "<path of the file>" "<link>" (curl.exe on Windows). The answer to that command has the media id. The link works for ${UPLOAD_LINK_MINUTES} minutes.`,
  parameters: linkFields,
  handler: async (args: Record<string, unknown>, req: PayloadRequest) => {
    const input = z.object(linkFields).parse(args)
    const alt = toAlt(input)
    if (!input.id && !alt.ar) return text('Error: alt (Arabic) is required for a new image.')
    const token = createUploadToken({ key: String(req.context.mcpKey), filename: input.filename, alt, id: input.id }, req.payload.secret)
    const link = `${requestOrigin(req)}${req.payload.config.routes.api}/mcp-upload?token=${token}`
    return text(JSON.stringify({ link, command: `curl -T "<path of the file>" "${link}"`, expiresInMinutes: UPLOAD_LINK_MINUTES }))
  },
}

/** The key's owner, if the key still exists, is not revoked and may still create upload links. */
async function grantOwner(req: PayloadRequest, key: string): Promise<TypedUser | undefined> {
  const { docs } = await req.payload.find({
    collection: 'payload-mcp-api-keys',
    // Payload empties apiKeyIndex when a key is revoked.
    where: { id: { equals: key }, apiKeyIndex: { exists: true } },
    depth: 1,
    limit: 1,
  })
  const doc = docs[0]
  if (!doc?.['payload-mcp-tool']?.createUploadLink || typeof doc.user !== 'object') return undefined
  return { ...doc.user, collection: 'users' }
}

/** Receives the file of `createUploadLink`: PUT /api/mcp-upload?token=… with the raw file as the body. */
export const uploadEndpoint: Endpoint = {
  path: '/mcp-upload',
  method: 'put',
  handler: async (req) => {
    const grant = readUploadToken(req.searchParams.get('token') ?? '', req.payload.secret)
    const user = grant && (await grantOwner(req, grant.key))
    if (!grant || !user) return Response.json({ error: 'The upload link is not valid or has expired. Ask for a new one.' }, { status: 403 })

    req.user = user
    try {
      if (!req.body) throw new ImageError('The file is empty.')
      const data = await readLimited(req.body as unknown as AsyncIterable<Uint8Array>)
      const media = await saveImage(req, await toImageFile(data, grant.filename), grant.alt, grant.id)
      return Response.json({ saved: true, media }, { status: 201 })
    } catch (err) {
      return Response.json({ error: describeError(req, err) }, { status: 400 })
    }
  },
}
