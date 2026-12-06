import type { Project } from '../payload-types'
import { mediaImage, normalizeUrl, type ImageData } from './payload-helpers'
import { paragraphs } from './text'

export type Discipline = 'design' | 'development'

export interface ProjectCardData {
  slug: string
  title: string
  category?: string
  summary: string
  discipline: Discipline
  cover?: ImageData
  coverPosition: 'center' | 'left' | 'right'
}

export interface GalleryShot extends ImageData {
  caption?: string
}

export interface ProjectDetailData extends ProjectCardData {
  client?: string
  period?: string
  tags: string[]
  body: string[]
  team: { name: string; role: string }[]
  sourceUrl?: string
  liveUrl?: string
  heroShot?: ImageData
  gallery: GalleryShot[]
}

interface Sortable {
  discipline?: Discipline | null
  order?: number | null
  slug: string
}

const byOrder = (a: Sortable, b: Sortable) => (a.order ?? 0) - (b.order ?? 0) || a.slug.localeCompare(b.slug)

/** Alternates design and development so lists look mixed, keeping each discipline's own order. */
export function mixed<T extends Sortable>(list: readonly T[]): T[] {
  const development = list.filter((p) => p.discipline === 'development').sort(byOrder)
  const design = list.filter((p) => p.discipline !== 'development').sort(byOrder)
  return Array.from({ length: Math.max(design.length, development.length) }, (_, i) => [design[i], development[i]])
    .flat()
    .filter((p): p is T => p !== undefined)
}

export function featuredFirst<T extends Sortable & { featured?: boolean | null }>(list: readonly T[]): T[] {
  return [...mixed(list.filter((p) => p.featured)), ...mixed(list.filter((p) => !p.featured))]
}

export function toCard(doc: Project): ProjectCardData {
  return {
    slug: doc.slug,
    title: doc.title,
    // Development projects use the company as category: no duplicate line when it is also the title.
    category: doc.category && doc.category !== doc.title ? doc.category : undefined,
    summary: doc.summary,
    discipline: doc.discipline === 'development' ? 'development' : 'design',
    cover: mediaImage(doc.coverImage, 'card'),
    coverPosition: doc.coverPosition ?? 'center',
  }
}

export function toDetail(doc: Project): ProjectDetailData {
  const description = doc.description?.trim() ?? ''
  return {
    ...toCard(doc),
    client: doc.client?.trim() || undefined,
    period: doc.period?.trim() || undefined,
    tags: (doc.tags ?? []).filter(Boolean),
    body: description === doc.summary.trim() ? [] : paragraphs(description),
    team: (doc.team ?? []).map(({ name, role }) => ({ name, role })),
    sourceUrl: normalizeUrl(doc.sourceUrl),
    liveUrl: normalizeUrl(doc.liveUrl),
    heroShot: doc.showCover === false ? undefined : mediaImage(doc.coverImage, 'full'),
    gallery: (doc.gallery ?? []).flatMap((row) => {
      const image = mediaImage(row.image, 'full')
      return image ? [{ ...image, caption: row.caption ?? undefined }] : []
    }),
  }
}

/** Phone screenshots of development projects are shown narrow, consecutive ones side by side. */
export function galleryRows(shots: readonly GalleryShot[], discipline: Discipline): { phone: boolean; shots: GalleryShot[] }[] {
  const isPhone = (s: GalleryShot) => discipline === 'development' && Boolean(s.width && s.height && s.width / s.height < 0.8)
  return shots.reduce<{ phone: boolean; shots: GalleryShot[] }[]>((rows, shot) => {
    const phone = isPhone(shot)
    const last = rows.at(-1)
    if (phone && last?.phone) return [...rows.slice(0, -1), { phone, shots: [...last.shots, shot] }]
    return [...rows, { phone, shots: [shot] }]
  }, [])
}
