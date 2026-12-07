const TATWEEL = /ـ+/g

/** Removes the decorative kashida stretch: for screen readers, search, and metadata. */
export const plain = (text: string): string => text.replace(TATWEEL, '')

/** The shorter stretch used on mobile (design.md §3). */
export const shortKashida = (text: string): string => text.replace(/ـ{3,}/g, 'ــ')

export const hasKashida = (text: string): boolean => text.includes('ـ')

export const isLatinOnly = (text: string): boolean => /[A-Za-z]/.test(text) && !/[؀-ۿ]/.test(text)

/** Splits a title around its highlighted part. An unknown highlight leaves the title whole. */
export function splitHighlight(title: string, highlight: string): { before: string; match: string; after: string } {
  const at = highlight ? title.indexOf(highlight) : -1
  if (at < 0) return { before: title, match: '', after: '' }
  return { before: title.slice(0, at), match: highlight, after: title.slice(at + highlight.length) }
}

/** "Title | Subtitle" → the second part goes on its own line. */
export function splitTitle(title: string): { main: string; sub?: string } {
  const at = title.indexOf(' | ')
  return at < 0 ? { main: title } : { main: title.slice(0, at), sub: title.slice(at + 3) }
}

export const paragraphs = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export function metaDescription(text: string, max = 155): string {
  const clean = plain(text).replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const space = cut.lastIndexOf(' ')
  const trimmed = cut.slice(0, space > 80 ? space : max).replace(/[.،,;؛:!؟…\s]+$/u, '')
  return `${trimmed}…`
}
