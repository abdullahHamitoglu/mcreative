export interface ImageData {
  url: string
  width?: number
  height?: number
  alt: string
}

type Size = 'thumbnail' | 'card' | 'full'
interface SizeDoc {
  url?: string | null
  width?: number | null
  height?: number | null
}
interface MediaDoc extends SizeDoc {
  alt?: string | null
  sizes?: Partial<Record<Size, SizeDoc>>
}

/** A populated upload as plain image data; an unpopulated id (deleted file, depth 0) gives undefined. */
export function mediaImage(value: unknown, size?: Size): ImageData | undefined {
  if (!value || typeof value !== 'object') return undefined
  const doc = value as MediaDoc
  const resized = size ? doc.sizes?.[size] : undefined
  const file = resized?.url ? resized : doc
  if (!file.url) return undefined
  return { url: file.url, width: file.width ?? undefined, height: file.height ?? undefined, alt: doc.alt ?? '' }
}

/** Editors naturally type "instagram.com/x" instead of a full URL — treat that as https. */
export function normalizeUrl(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  // Any other scheme (javascript:, data:, …) must never reach an href.
  return /^[a-z][a-z\d+.-]*:(?!\d)/i.test(trimmed) ? undefined : `https://${trimmed}`
}

export function rowId(id: string | null | undefined, fallbackPrefix: string, index: number): string {
  return id || `${fallbackPrefix}-${index}`
}
