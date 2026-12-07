import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { MAX_IMAGE_BYTES, fileName, imageFromSource, isPublicAddress, parseImageUrl, readLimited, toImageFile } from './image'
import { keepRowIds } from './row-ids'
import { UPLOAD_LINK_MINUTES, createUploadToken, readUploadToken } from './upload-token'

const png = () => sharp({ create: { width: 4, height: 2, channels: 3, background: '#24f' } }).png().toBuffer()

test('only public internet addresses are downloaded from', () => {
  for (const ok of ['1.1.1.1', '172.32.0.1', '2606:4700::1111']) assert.ok(isPublicAddress(ok), ok)
  for (const bad of ['127.0.0.1', '0.0.0.0', '10.0.1.5', '172.17.0.2', '192.168.1.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '2002:a00:1::', 'x'])
    assert.ok(!isPublicAddress(bad), bad)
})

test('image links must be https, also after a redirect, and a literal private address is refused', () => {
  assert.equal(parseImageUrl('/b.png', new URL('https://a.co/x')).href, 'https://a.co/b.png')
  for (const bad of ['nope', 'http://a.co/a.png', 'file:///etc/passwd', 'https://127.0.0.1/a.png', 'https://2130706433/', 'https://[::1]/a.png', 'https://[::ffff:10.0.0.1]/'])
    assert.throws(() => parseImageUrl(bad), Error, bad)
})

test('a host name that points to this computer is refused', async () => {
  await assert.rejects(imageFromSource({ url: 'https://localhost/a.png' }), /not a public website/)
})

test('file names become short ASCII names without a path', () => {
  assert.equal(fileName('My Photo (1).JPG', '.jpg'), 'my-photo-1.jpg')
  assert.equal(fileName('..\\..\\x/../secret.png', '.png'), 'secret.png')
  assert.equal(fileName('صورة.png', '.png'), 'image.png')
  assert.equal(fileName('', '.webp'), 'image.webp')
})

test('the type comes from the content, and SVG, HTML and broken files are refused', async () => {
  const file = await toImageFile(await png(), 'cover.html')
  assert.deepEqual([file.name, file.mimetype, file.size], ['cover.png', 'image/png', file.data.length])
  for (const bad of ['<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><script/></svg>', '<html></html>', ''])
    await assert.rejects(toImageFile(Buffer.from(bad), 'a.png'))
})

test('base64 works with and without a data prefix; exactly one source is needed', async () => {
  const base64 = (await png()).toString('base64')
  assert.equal((await imageFromSource({ base64, filename: 'a' })).name, 'a.png')
  assert.equal((await imageFromSource({ base64: `data:image/png;base64,${base64}` })).name, 'image.png')
  await assert.rejects(imageFromSource({}), /exactly one/)
  await assert.rejects(imageFromSource({ base64, url: 'https://a.co/a.png' }), /exactly one/)
  await assert.rejects(imageFromSource({ base64: '***' }), /not valid/)
})

test('reading stops at the size limit', async () => {
  async function* endless() {
    for (;;) yield new Uint8Array(1024 * 1024)
  }
  await assert.rejects(readLimited(endless()), new RegExp(`${MAX_IMAGE_BYTES / 1024 / 1024} MB`))
})

test('list items keep their ids when they are edited, removed, added or moved', () => {
  const old = { gallery: [{ id: '1', image: 'a', caption: 'A' }, { id: '2', image: 'b', caption: null }, { id: '3', image: 'c', caption: 'C' }] }
  const ids = (gallery: object[]) => keepRowIds({ gallery }, old).gallery.map((row) => (row as { id?: string }).id)
  const [a, b, c] = [{ image: 'a', caption: 'A' }, { image: 'b' }, { caption: 'C', image: 'c' }]
  assert.deepEqual(ids([a, b, c]), ['1', '2', '3'])
  assert.deepEqual(ids([{ ...a, caption: 'new' }, b, { ...c, caption: 'new' }]), ['1', '2', '3'])
  assert.deepEqual(ids([a, c]), ['1', '3'])
  assert.deepEqual(ids([c, a, b]), ['3', '1', '2'])
  assert.deepEqual(ids([a, b, c, { image: 'd' }]), ['1', '2', '3', undefined])
  assert.deepEqual(ids([{ ...a, id: '3' }, c]), ['3', '2'])
  assert.deepEqual(ids([{ ...a, id: 'new1' }, { ...c, id: 'new2' }]), ['1', '3'])
})

test('lists inside groups are matched too; plain lists and new documents are left alone', () => {
  const old = { how: { steps: [{ id: 's1', title: 'x' }] }, tags: ['t'] }
  assert.deepEqual(keepRowIds({ how: { steps: [{ title: 'y' }] }, tags: ['u', 'v'] }, old), { how: { steps: [{ title: 'y', id: 's1' }] }, tags: ['u', 'v'] })
  assert.deepEqual(keepRowIds({ steps: [{ title: 'y' }] }, undefined), { steps: [{ title: 'y' }] })
})

test('an upload link cannot be changed, made with another secret, or used late', () => {
  const token = createUploadToken({ key: 'k1', filename: 'a.png', alt: { ar: 'صورة' } }, 's', 0)
  assert.equal(readUploadToken(token, 's', 1000)?.alt.ar, 'صورة')
  assert.equal(readUploadToken(token, 's', UPLOAD_LINK_MINUTES * 60_000), undefined)
  assert.equal(readUploadToken(token, 'other', 1000), undefined)
  const [, signature] = token.split('.')
  const forged = Buffer.from(JSON.stringify({ key: 'k2', expires: 9e15 })).toString('base64url')
  for (const bad of [`${forged}.${signature}`, forged, `${forged}.`, '', '.']) assert.equal(readUploadToken(bad, 's', 1000), undefined)
})
