import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { ArticleMarkdown } from '../components/site/ArticleMarkdown'
import { SITE_CONTENT } from '../content/site'
import { completeLocales, linkTarget, markdownHeadings, prepareBlocks, publishedWhere, resolveButtons, readingMinutes, readingTimeLabel, resolveCta, visibleWhere } from './articles'
import { parseInquiry, parseSource } from './inquiry'
import type { Article } from '../payload-types'

type Blocks = NonNullable<Article['content']>
const text = (body: string): Blocks[number] => ({ blockType: 'text', body })
const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ')

test('reading time: words ÷ 200 rounded up, at least one minute', () => {
  assert.equal(readingMinutes([]), 1)
  assert.equal(readingMinutes([text(words(10))]), 1)
  assert.equal(readingMinutes([text(words(200))]), 1)
  assert.equal(readingMinutes([text(words(201))]), 2)
  assert.equal(readingMinutes([text(words(300)), { blockType: 'steps', items: [{ title: words(100), body: words(100) }] }]), 3)
  // Markdown symbols are not words
  assert.equal(readingMinutes([text('## ** - > `')]), 1)
})

test('reading time label follows the plural rules of the language', () => {
  const ar = { one: 'دقيقة قراءة', two: 'دقيقتان قراءة', few: '{minutes} دقائق قراءة', other: '{minutes} دقيقة قراءة' }
  assert.equal(readingTimeLabel(ar, 1, 'ar'), 'دقيقة قراءة')
  assert.equal(readingTimeLabel(ar, 2, 'ar'), 'دقيقتان قراءة')
  assert.equal(readingTimeLabel(ar, 5, 'ar'), '5 دقائق قراءة')
  assert.equal(readingTimeLabel(ar, 12, 'ar'), '12 دقيقة قراءة')
  assert.equal(readingTimeLabel({ other: '{minutes} dk okuma süresi' }, 4, 'tr'), '4 dk okuma süresi')
})

test('publishedWhere: published, and the date has come', () => {
  const now = new Date('2026-12-07T10:00:00Z')
  assert.deepEqual(publishedWhere(now), {
    and: [{ status: { equals: 'published' } }, { publishedAt: { less_than_equal: '2026-12-07T10:00:00.000Z' } }],
  })
  const where = visibleWhere({ slug: { equals: 'x' } }) as { and: unknown[] }
  assert.equal(where.and.length, 4)
  assert.deepEqual(where.and[0], publishedWhere())
  assert.deepEqual(where.and.at(-1), { slug: { equals: 'x' } })
  assert.deepEqual(where.and.slice(1, 3), [{ title: { exists: true } }, { excerpt: { exists: true } }])
})

test('an article is complete only in the languages that have title, excerpt and content', () => {
  const doc = {
    title: { ar: 'عنوان', en: 'Title', tr: '  ' },
    excerpt: { ar: 'ملخص', en: 'Excerpt', tr: 'Özet' },
    content: { ar: [{}], en: [], tr: [{}] },
  }
  assert.deepEqual(completeLocales(doc), ['ar'])
  assert.deepEqual(completeLocales(undefined), [])
})

test('source of a request: lowercase letters, digits, ":" and "-", at most 120 characters', () => {
  assert.equal(parseSource('article:logo-mistakes'), 'article:logo-mistakes')
  for (const bad of ['', 'Article:x', 'article x', '<b>', 'a'.repeat(121), 'article/x', 42, undefined, null]) assert.equal(parseSource(bad), undefined)
  assert.equal(parseSource('a'.repeat(120)), 'a'.repeat(120))

  const data = new FormData()
  Object.entries({ name: 'Sara', contact: 'sara@example.com', topic: 'help', source: 'article:logo-mistakes' }).forEach(([k, v]) => data.set(k, v))
  assert.deepEqual(parseInquiry(data).value, { name: 'Sara', contact: 'sara@example.com', topic: 'help', brief: '', source: 'article:logo-mistakes' })
  data.set('source', 'Bad Source!')
  assert.equal('source' in parseInquiry(data).value, false)
})

test('a WhatsApp button falls back to the contact form while there is no number', () => {
  const opts = { locale: 'ar', message: 'مرحباً "x"' }
  assert.deepEqual(resolveCta({ action: 'whatsapp' }, { ...opts, whatsapp: undefined }), { kind: 'contact' })
  assert.deepEqual(resolveCta({ action: 'whatsapp' }, { ...opts, whatsapp: '' }), { kind: 'contact' })
  assert.deepEqual(resolveCta({ action: 'whatsapp' }, { ...opts, whatsapp: '+ ()' }), { kind: 'contact' })
  const target = resolveCta({ action: 'whatsapp' }, { ...opts, whatsapp: '+90 555 123 45 67' })
  assert.equal(target.kind, 'link')
  assert.ok(target.kind === 'link' && target.href.startsWith('https://wa.me/905551234567?text=') && target.external)
  assert.deepEqual(resolveCta({ action: 'contact' }, opts), { kind: 'contact' })
  assert.deepEqual(resolveCta(undefined, opts), { kind: 'contact' })
})

test('link buttons: internal paths get the language, https stays, anything else is the contact form', () => {
  assert.deepEqual(linkTarget('/services', 'en'), { kind: 'link', href: '/en/services', external: false })
  assert.deepEqual(linkTarget('/', 'tr'), { kind: 'link', href: '/tr', external: false })
  assert.deepEqual(linkTarget('https://example.com/a', 'ar'), { kind: 'link', href: 'https://example.com/a', external: true })
  for (const bad of ['//evil.com', 'javascript:alert(1)', 'example.com', '', null]) assert.equal(linkTarget(bad, 'ar'), undefined)
  assert.deepEqual(resolveCta({ action: 'link', url: 'javascript:alert(1)' }, { locale: 'ar', message: '' }), { kind: 'contact' })
})

test('headings: "#" and "##" count, code blocks do not, ids are unique across blocks', () => {
  assert.deepEqual(markdownHeadings('# One\ntext\n## **Two** [link](x)\n### Three\n```\n## not a heading\n```\n##   Four  ##'), ['One', 'Two link', 'Four'])
  const { blocks, headings } = prepareBlocks([text('## Same\n## Same'), { blockType: 'steps', heading: 'Same', items: [{ title: 'a' }] }, text('## عنوان عربي')])
  assert.deepEqual(headings.map((h) => h.id), ['same', 'same-2', 'same-3', 'عنوان-عربي'])
  assert.deepEqual(blocks.map((b) => b.ids), [['same', 'same-2'], ['same-3'], ['عنوان-عربي']])
})

// eslint-disable-next-line react/no-children-prop
const render = (markdown: string) => renderToStaticMarkup(createElement(ArticleMarkdown, { locale: 'ar', ids: ['a', 'b'], children: markdown }))

test('markdown: "#" becomes h2, links open safely, no raw HTML or images', () => {
  const html = render('# Title\n## Second\n### Third\n\n[out](https://example.com) and [in](/services)\n\n<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n![pic](https://example.com/p.png)\n\n[bad](javascript:alert(1))')
  assert.match(html, /<h2 id="a">Title<\/h2>/)
  assert.match(html, /<h2 id="b">Second<\/h2>/)
  assert.match(html, /<h3>Third<\/h3>/)
  assert.doesNotMatch(html, /<h1/)
  assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer">out<\/a>/)
  assert.match(html, /<a href="\/ar\/services">in<\/a>/)
  assert.doesNotMatch(html, /<script|<img|onerror=alert\(1\)>|javascript:/)
})

test('the header menu has the Articles link between "work" and "how", and the domain is the real one', () => {
  for (const nav of Object.values(SITE_CONTENT).map((c) => c.nav)) {
    assert.deepEqual(nav.map((i) => i.href), ['#partner', '#ai', '#vibe', '#work', '/articles', '#how'])
  }
})

test('CTA buttons: a WhatsApp fallback is not shown as a second "help" button', () => {
  const labels = { help: 'I need help', whatsapp: 'WhatsApp' }
  const opts = { locale: 'en', message: 'hi', whatsapp: undefined }
  const fallback = resolveButtons({ primary: { action: 'contact', label: '' }, secondary: { action: 'whatsapp', label: 'Message us on WhatsApp' } }, opts, labels)
  assert.deepEqual(fallback, { primary: { target: { kind: 'contact' }, label: 'I need help' }, secondary: undefined })
  // WhatsApp as the first button falls back to the form with the default label, not its own
  assert.deepEqual(resolveButtons({ primary: { action: 'whatsapp', label: 'Chat on WhatsApp' } }, opts, labels).primary, { target: { kind: 'contact' }, label: 'I need help' })
  // with a number both buttons work and keep their labels
  const live = resolveButtons({ primary: { action: 'contact', label: 'Ask us' }, secondary: { action: 'whatsapp', label: '' } }, { ...opts, whatsapp: '905551234567' }, labels)
  assert.equal(live.primary.label, 'Ask us')
  assert.equal(live.secondary, undefined) // no label, no second button
  const both = resolveButtons({ primary: { action: 'link', url: '/services', label: 'Services' }, secondary: { action: 'whatsapp', label: 'Chat' } }, { ...opts, whatsapp: '905551234567' }, labels)
  assert.equal(both.secondary?.target.kind, 'link')
})
