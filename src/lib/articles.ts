import type { Where } from 'payload'
import type { Article } from '../payload-types'
import { LOCALES, type Locale } from '../i18n/locales'
import { isArticleCategory, type ArticleCategory } from './article-types'
import { mediaImage, normalizeUrl, type ImageData } from './payload-helpers'

export const PAGE_SIZE = 12
export const MIN_TOC_HEADINGS = 3

/**
 * Visitors see published articles whose date has come. The Local API ignores access rules, so every
 * query of the website passes this explicitly.
 */
export function publishedWhere(now: Date = new Date()): Where {
  return { and: [{ status: { equals: 'published' } }, { publishedAt: { less_than_equal: now.toISOString() } }] }
}

/** Published, and written in this language: title and excerpt exist (the Local API gets `fallbackLocale: false`). */
export function visibleWhere(extra?: Where): Where {
  return { and: [publishedWhere(), { title: { exists: true } }, { excerpt: { exists: true } }, ...(extra ? [extra] : [])] }
}

type Blocks = NonNullable<Article['content']>
type Block = Blocks[number]
export type CtaFields = Pick<Extract<Block, { blockType: 'cta' }>, 'heading' | 'text' | 'primary' | 'secondary'>

const WORDS_PER_MINUTE = 200

const clean = (text: string | null | undefined): string => text ?? ''

/** The text a reader goes through, block by block. */
export function blocksText(content: readonly Block[] | null | undefined): string {
  return (content ?? [])
    .flatMap((block): string[] => {
      switch (block.blockType) {
        case 'text':
          return [clean(block.body)]
        case 'steps':
          return [clean(block.heading), ...(block.items ?? []).flatMap((item) => [clean(item.title), clean(item.body)])]
        case 'callout':
          return [clean(block.title), clean(block.body)]
        case 'compare':
          return [clean(block.wrongTitle), clean(block.wrong), clean(block.rightTitle), clean(block.right)]
        default:
          return []
      }
    })
    .join('\n')
}

/** Words ÷ 200, at least one minute. */
export function readingMinutes(content: readonly Block[] | null | undefined): number {
  const words = blocksText(content)
    .replace(/[#*_`>[\]()|~-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

export type PluralTexts = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>

export function readingTimeLabel(texts: PluralTexts, minutes: number, locale: string): string {
  const rule = new Intl.PluralRules(locale).select(minutes)
  return (texts[rule] ?? texts.other).replace('{minutes}', String(minutes))
}

/** Latin digits in Arabic too, like the rest of the site. */
export function formatDate(value: string | Date, locale: string): string {
  const tag = locale === 'ar' ? 'ar-u-nu-latn' : locale
  return new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value))
}

// ─── Call to action ─────────────────────────────────────────────────────────

export type CtaTarget = { kind: 'contact' } | { kind: 'link'; href: string; external: boolean }

type Button = { action?: 'contact' | 'whatsapp' | 'link' | null; url?: string | null } | null | undefined

/** "/services" → "/en/services"; "https://…" stays; anything else (javascript:, //evil) is no link. */
export function linkTarget(url: string | null | undefined, locale: string): CtaTarget | undefined {
  const value = url?.trim()
  if (!value) return undefined
  if (value.startsWith('/') && !value.startsWith('//')) return { kind: 'link', href: `/${locale}${value === '/' ? '' : value}`, external: false }
  const normalized = /^https?:\/\//i.test(value) ? normalizeUrl(value) : undefined
  return normalized ? { kind: 'link', href: normalized, external: true } : undefined
}

export function whatsappLink(digits: string | undefined, message: string): string | undefined {
  const number = digits?.replace(/\D/g, '')
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : undefined
}

/** A button that cannot work (WhatsApp without a number, a link without a valid address) falls back to the contact form. */
export function resolveCta(button: Button, opts: { locale: string; whatsapp?: string; message: string }): CtaTarget {
  if (button?.action === 'whatsapp') {
    const href = whatsappLink(opts.whatsapp, opts.message)
    return href ? { kind: 'link', href, external: true } : { kind: 'contact' }
  }
  if (button?.action === 'link') return linkTarget(button.url, opts.locale) ?? { kind: 'contact' }
  return { kind: 'contact' }
}

export interface CtaButton {
  label: string
  target: CtaTarget
}

type ButtonData = (Button & { label?: string | null }) | null | undefined

/**
 * The buttons of a call to action. A WhatsApp button that fell back to the contact form says the default
 * "I need help" (its own label would promise WhatsApp), and it is dropped when the first button already is
 * that form. The second button exists only when it has a label.
 */
export function resolveButtons(
  data: { primary?: ButtonData; secondary?: ButtonData } | null | undefined,
  opts: { locale: string; whatsapp?: string; message: string },
  labels: { help: string; whatsapp: string },
): { primary: CtaButton; secondary?: CtaButton } {
  const make = (button: ButtonData): CtaButton => {
    const target = resolveCta(button, opts)
    const fellBack = button?.action === 'whatsapp' && target.kind === 'contact'
    const own = button?.label?.trim()
    return { target, label: fellBack ? labels.help : own || (button?.action === 'whatsapp' ? labels.whatsapp : labels.help) }
  }
  const primary = make(data?.primary)
  const secondary = data?.secondary?.label?.trim() ? make(data.secondary) : undefined
  return { primary, secondary: secondary?.target.kind === 'contact' && primary.target.kind === 'contact' ? undefined : secondary }
}

// ─── Reading column ─────────────────────────────────────────────────────────

export interface Heading {
  id: string
  text: string
}

const inlineText = (text: string): string =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim()

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

/** The h2 headings of a Markdown text: "# " counts too, because it is shown as h2. Code blocks are skipped. */
export function markdownHeadings(markdown: string): string[] {
  let fenced = false
  return markdown.split('\n').flatMap((line) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    const match = !fenced && /^ {0,3}#{1,2}[ \t]+(.+?)[ \t#]*$/.exec(line)
    return match ? [inlineText(match[1])] : []
  })
}

export interface PreparedBlock {
  block: Block
  /** The ids of the h2 headings that appear inside this block, in order. */
  ids: string[]
}

/** Gives each h2 of the article an id that is unique across all blocks, and collects the table of contents. */
export function prepareBlocks(content: readonly Block[] | null | undefined): { blocks: PreparedBlock[]; headings: Heading[] } {
  const used = new Map<string, number>()
  const headings: Heading[] = []
  const claim = (text: string): string => {
    const base = slugifyHeading(text)
    const count = used.get(base) ?? 0
    used.set(base, count + 1)
    const id = count ? `${base}-${count + 1}` : base
    headings.push({ id, text })
    return id
  }
  const blocks = (content ?? []).map((block): PreparedBlock => {
    if (block.blockType === 'text') return { block, ids: markdownHeadings(clean(block.body)).map(claim) }
    if (block.blockType === 'steps' && block.heading?.trim()) return { block, ids: [claim(block.heading.trim())] }
    return { block, ids: [] }
  })
  return { blocks, headings }
}

// ─── Article data ───────────────────────────────────────────────────────────

export interface ArticleCardData {
  slug: string
  title: string
  excerpt: string
  category: ArticleCategory
  publishedAt?: string
  readingTime: number
  cover?: ImageData
}

/** Complete in this language: the three texts exist. */
export function isComplete(doc: Pick<Article, 'title' | 'excerpt' | 'content'>): boolean {
  return Boolean(doc.title?.trim() && doc.excerpt?.trim() && doc.content?.length)
}

type Localized<T> = Partial<Record<string, T>> | undefined

/** The languages in which an article read with `locale: 'all'` is complete. */
export function completeLocales(doc: { title?: Localized<string>; excerpt?: Localized<string>; content?: Localized<unknown[]> } | undefined): Locale[] {
  return LOCALES.filter((l) => Boolean(doc?.title?.[l]?.trim() && doc.excerpt?.[l]?.trim() && doc.content?.[l]?.length))
}

export function toCard(doc: Article): ArticleCardData {
  return {
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    category: isArticleCategory(doc.category) ? doc.category : 'branding',
    publishedAt: doc.publishedAt ?? undefined,
    readingTime: doc.readingTime && doc.readingTime > 0 ? doc.readingTime : readingMinutes(doc.content),
    cover: mediaImage(doc.coverImage, 'card'),
  }
}
