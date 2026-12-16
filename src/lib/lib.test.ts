import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isContact, parseInquiry } from './inquiry'
import { resolveNav } from './nav'
import { mediaImage, normalizeUrl } from './payload-helpers'
import { ALL_CATEGORY, categoryFilters, featuredFirst, galleryRows, matchesCategory, mixed, resolveCategoryHash, toCard, toDetail } from './projects'
import { createRateLimiter } from './rate-limit'
import { resolveSiteUrl } from './site-url'
import { metaDescription, plain, shortKashida, splitHighlight, splitTitle } from './text'
import type { Project } from '../payload-types'

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  Object.entries(fields).forEach(([k, v]) => data.set(k, v))
  return data
}

test('kashida: plain word for readers, short stretch for mobile', () => {
  assert.equal(plain('تنجــــح'), 'تنجح')
  assert.equal(shortKashida('تنجــــح'), 'تنجــح')
  assert.equal(shortKashida('مجانـــاً'), 'مجانــاً')
})

test('splitHighlight keeps the full title, also when the highlight is not in it', () => {
  assert.deepEqual(splitHighlight('لنبنِ نجاحك القادم', 'نجاحك'), { before: 'لنبنِ ', match: 'نجاحك', after: ' القادم' })
  assert.deepEqual(splitHighlight('Title', 'other'), { before: 'Title', match: '', after: '' })
  assert.deepEqual(splitHighlight('Title', ''), { before: 'Title', match: '', after: '' })
})

test('splitTitle and metaDescription', () => {
  assert.deepEqual(splitTitle('A | B'), { main: 'A', sub: 'B' })
  assert.deepEqual(splitTitle('A'), { main: 'A' })
  assert.ok(metaDescription('word '.repeat(80)).length <= 156)
  assert.equal(metaDescription(`${'كلمة '.repeat(22)}نهاية. ${'زيادة '.repeat(20)}`, 120).endsWith('.…'), false)
  assert.ok(metaDescription(`${'كلمة '.repeat(22)}نهاية. ${'زيادة '.repeat(20)}`, 120).endsWith('نهاية…'))
})

test('contact accepts an email or a phone number only', () => {
  for (const ok of ['a@b.co', '+90 555 123 45 67', '905551234567']) assert.ok(isContact(ok), ok)
  for (const bad of ['', 'abc', '123', 'a@b', 'call me 5551234567']) assert.ok(!isContact(bad), bad)
})

test('parseInquiry trims, caps length, defaults the topic, and reports invalid fields', () => {
  const good = parseInquiry(form({ name: '  Sara ', contact: 'a@b.co', topic: 'ai', brief: 'x'.repeat(9000) }))
  assert.deepEqual(good.invalid, [])
  assert.equal(good.value.name, 'Sara')
  assert.equal(good.value.topic, 'ai')
  assert.equal(good.value.brief.length, 4000)
  const bad = parseInquiry(form({ name: ' ', contact: 'x', topic: 'hack' }))
  assert.deepEqual(bad.invalid, ['name', 'contact'])
  assert.equal(bad.value.topic, 'idea')
})

test('rate limiter blocks after the limit and opens again after the window', () => {
  const allow = createRateLimiter({ max: 2, windowMs: 100 })
  assert.deepEqual([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2), allow('a', 101)], [true, true, false, true, true])
})

test('the public address is never localhost', () => {
  for (const bad of [undefined, '', 'mcreative', 'ftp://a.b', 'http://localhost:3000', 'http://127.0.0.1', 'http://0.0.0.0:3000', 'http://[::1]:3000'])
    assert.equal(resolveSiteUrl(bad).origin, 'https://mcreative.agency', bad)
  assert.equal(resolveSiteUrl(' https://trial.example.com/ ').origin, 'https://trial.example.com')
})

test('normalizeUrl adds https and rejects other schemes', () => {
  assert.equal(normalizeUrl(' instagram.com/x '), 'https://instagram.com/x')
  assert.equal(normalizeUrl('http://a.b'), 'http://a.b')
  assert.equal(normalizeUrl('localhost:3000/x'), 'https://localhost:3000/x')
  assert.equal(normalizeUrl('javascript:alert(1)'), undefined)
  assert.equal(normalizeUrl(''), undefined)
})

test('mediaImage falls back to the original when the size was not generated', () => {
  assert.equal(mediaImage('id'), undefined)
  const doc = { url: '/o.webp', width: 10, height: 5, alt: 'x', sizes: { full: { url: null } } }
  assert.deepEqual(mediaImage(doc, 'full'), { url: '/o.webp', width: 10, height: 5, alt: 'x' })
})

test('projects alternate design and development, featured first', () => {
  const p = (slug: string, discipline: 'design' | 'development', order: number, featured = false) => ({ slug, discipline, order, featured })
  const list = [p('d2', 'design', 2), p('v1', 'development', 1), p('d1', 'design', 1, true), p('v0', 'development', 0, true), p('d3', 'design', 3)]
  assert.deepEqual(mixed(list).map((x) => x.slug), ['d1', 'v0', 'd2', 'v1', 'd3'])
  assert.deepEqual(featuredFirst(list).map((x) => x.slug), ['d1', 'v0', 'd2', 'v1', 'd3'])
})

test('a description equal to the summary is not repeated', () => {
  const doc = { slug: 's', title: 'T', summary: 'Same', description: 'Same ', category: 'T', coverImage: 'id' } as unknown as Project
  assert.deepEqual(toDetail(doc).body, [])
  assert.equal(toDetail(doc).category, undefined)
  assert.equal(toDetail(doc).filterCategory, 'T')
  assert.deepEqual(toDetail({ ...doc, description: 'One\n\nTwo' }).body, ['One', 'Two'])
})

test('category filters collect trimmed categories, keep projects whose title equals category, and resolve encoded hashes', () => {
  const doc = (slug: string, title: string, category?: string) =>
    toCard({ slug, title, summary: 'S', discipline: 'design', category, coverImage: 'id' } as unknown as Project)
  const cards = [
    doc('a', 'Waredly', 'تصميم الويب'),
    doc('b', 'Hzaya', ' الهوية البصرية '),
    doc('c', 'Social Media Design', 'Social Media Design'),
    doc('d', 'Food Post', 'Social Media Design'),
    doc('e', 'Logo Folio', 'الهوية البصرية'),
    doc('f', 'Uncategorized', '   '),
  ]

  const filters = categoryFilters(cards)
  assert.deepEqual(filters, [
    { key: 'تصميم الويب', count: 1 },
    { key: 'الهوية البصرية', count: 2 },
    { key: 'Social Media Design', count: 2 },
  ])
  assert.equal(cards[2].category, undefined)
  assert.deepEqual(
    cards.filter((c) => matchesCategory(c, 'Social Media Design')).map((c) => c.slug),
    ['c', 'd'],
  )
  assert.deepEqual(
    cards.filter((c) => matchesCategory(c, ALL_CATEGORY)).map((c) => c.slug),
    ['a', 'b', 'c', 'd', 'e', 'f'],
  )
  assert.equal(resolveCategoryHash(`#${encodeURIComponent('الهوية البصرية')}`, filters), 'الهوية البصرية')
  assert.equal(resolveCategoryHash('#Social%20Media%20Design', filters), 'Social Media Design')
  assert.equal(resolveCategoryHash('#design', filters), ALL_CATEGORY)
  assert.equal(resolveCategoryHash('#%E0%A4%A', filters), ALL_CATEGORY)
})

test('consecutive phone screenshots share a row, only for development', () => {
  const phone = { url: 'p', width: 400, height: 800, alt: '' }
  const wide = { url: 'w', width: 1600, height: 900, alt: '' }
  assert.deepEqual(galleryRows([phone, phone, wide, phone], 'development').map((r) => r.shots.length), [2, 1, 1])
  assert.equal(galleryRows([phone, phone], 'design').length, 2)
})

test('nav sections are anchors at home and links elsewhere', () => {
  const items = [
    { label: 'AI', href: '#ai' },
    { label: 'Work', href: '#work' },
    { label: 'About', href: '/about' },
  ]
  assert.deepEqual(resolveNav(items, 'ar', true, '').map((l) => l.href), ['#ai', '#work', '/ar/about'])
  const inner = resolveNav(items, 'en', false, '/projects/x')
  assert.deepEqual(inner.map((l) => l.href), ['/en#ai', '/en/projects', '/en/about'])
  assert.deepEqual(inner.map((l) => Boolean(l.current)), [false, true, false])
})
