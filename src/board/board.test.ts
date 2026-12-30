import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { config as proxyConfig } from '../proxy'
import { hashKey, identify, loadHashes, type KeyHashes } from './auth'
import { corsHeaders } from './endpoints'
import { boardInput, entryInput, replyInput } from './input'

const key = () => randomBytes(32).toString('base64url')
const [agent, first, second] = [key(), key(), key()]
const hashes: KeyHashes = {
  agent: [hashKey(agent)],
  people: [
    { board: 'one', author: 'أ', hash: hashKey(first) },
    { board: 'two', author: 'ب', hash: hashKey(second) },
  ],
}

test('a key gives only its own role and board', () => {
  assert.deepEqual(identify(`Bearer ${agent}`, hashes), { role: 'agent' })
  assert.deepEqual(identify(`Bearer ${first}`, hashes), { role: 'owner', board: 'one', author: 'أ' })
  assert.deepEqual(identify(`Bearer ${second}`, hashes), { role: 'owner', board: 'two', author: 'ب' })
})

test('anything else is nobody', () => {
  for (const header of [null, '', 'Bearer ', `Bearer ${key()}`, first, `bearer ${first}`, `Bearer ${first}x`, `Bearer ${hashKey(first)}`]) {
    assert.equal(identify(header, hashes), undefined)
  }
  assert.equal(identify(`Bearer ${agent}`, { agent: [''], people: [] }), undefined)
})

test('the repo has one hash per board and no key', () => {
  const { agent, people } = loadHashes('')
  const all = [...agent, ...people.map(({ hash }) => hash)]
  assert.ok(all.every((hash) => /^[0-9a-f]{64}$/.test(hash)))
  assert.equal(new Set(all).size, all.length)
})

const color = '#000000'
const theme = { font: 'ko', accent: color, ink: color, press: color, focus: color, bg: color, fg: color, soft: color, muted: color, border: color }
const board = (idea: object, more: object[] = []) => ({
  title: 'لوحة',
  data: { updated: '2026-12-30 10:00', theme, ideas: [{ n: 1, g: 'قسم', s: 'decide', t: 'فكرة', ...idea }, ...more] },
})

test('a published board drops local files and refuses local paths and unsafe links', () => {
  const saved = boardInput.parse(board({ files: [['ملف', 'a/b.md']], src: [['موقع', 'https://example.com']] }))
  assert.ok(!('files' in saved.data.ideas[0]))
  const at = '2026-12-30T17:04:00+03:00'
  assert.deepEqual(boardInput.parse(board({ ask: { t: 'مين بيرد؟', at } })).data.ideas[0].ask, { t: 'مين بيرد؟', at })
  assert.equal(boardInput.safeParse(board({ dec: { t: 'نعملها', at: '2026-12-30 17:04' } })).success, false)
  assert.equal(boardInput.safeParse(board({ d: 'شوف /Users/me/file' })).success, false)
  assert.equal(boardInput.safeParse(board({ src: [['x', 'javascript:alert(1)']] })).success, false)
  assert.equal(boardInput.safeParse(board({ img: 'data:image/svg+xml;base64,AAAA' })).success, false)
  assert.equal(boardInput.safeParse(board({}, [{ n: 1, g: 'قسم', s: 'done', t: 'مكرّر' }])).success, false)
})

test('entries need text, except a "done" mark', () => {
  const base = { id: randomUUID(), n: 1 }
  assert.equal(entryInput.safeParse({ ...base, type: 'executed' }).success, true)
  assert.equal(entryInput.safeParse({ ...base, type: 'comment', text: '  ' }).success, false)
  assert.equal(entryInput.safeParse({ ...base, type: 'comment', text: 'x'.repeat(4001) }).success, false)
  assert.equal(entryInput.safeParse({ ...base, type: 'reply', text: 'x' }).success, false)
  assert.equal(replyInput.safeParse({ id: '6'.repeat(24), status: 'closed', reply: '' }).success, false)
})

test('only the Mattam sites may call the API from a browser', () => {
  assert.equal(corsHeaders('https://mattam-os.com')['Access-Control-Allow-Origin'], 'https://mattam-os.com')
  for (const origin of [null, 'null', 'https://mattam-os.com.evil.com', 'http://mattam-os.com']) assert.deepEqual(corsHeaders(origin), {})
})

test('board links are not sent to a language, other pages still are', () => {
  const redirected = (path: string) => new RegExp(`^${proxyConfig.matcher[0]}$`).test(path)
  assert.equal(redirected('/board/any'), false)
  for (const path of ['/', '/board', '/boards', '/articles']) assert.equal(redirected(path), true)
})
