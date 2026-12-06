/**
 * Loads the snapshot made by `pnpm sync:projects` (sync/data/projects.json + sync/assets) into Payload.
 * Safe to run again: projects are matched by sync id, then by slug (which adopts projects imported by
 * the previous version of the site), unchanged images are not uploaded twice, projects marked
 * "syncLocked" are skipped, and nothing is ever deleted. `liveUrl` and `team` are never touched.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'
import config from '../payload.config'
import { LOCALES, type Locale } from '../i18n/locales'

const SYNC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../sync')
const MIME: Record<string, string> = { '.webp': 'image/webp', '.jpg': 'image/jpeg' }

type PayloadInstance = Awaited<ReturnType<typeof getPayload>>
type Text = Record<'ar' | 'en', string> & { tr?: string }

interface SnapshotImage {
  src: string
  width: number
  height: number
  alt: string
  caption?: string
}

interface SnapshotProject {
  id: string
  source: 'muomen' | 'abdullah'
  discipline: 'design' | 'development'
  slug: string
  title: Text
  summary: Text
  body: Text
  category: Text
  period: Text
  tags: string[]
  company: string
  cover: SnapshotImage | null
  og: string
  gallery: SnapshotImage[]
  coverInGallery: boolean
  featured: boolean
  order: number
  sourceUrl: string
}

/** The snapshot's body is simple, already escaped HTML; Payload stores it as plain paragraphs. */
function htmlToText(html: string): string {
  return html
    .replace(/<li>/g, '• ')
    .replace(/<br>|<\/(p|h\d|li|blockquote)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .trim()
}

const inLocale = (text: Text, locale: Locale): string => text[locale] || text.en || text.ar

/** Cover crop in the cards (identity designer's decision): wide development covers keep their left side. */
function coverPosition(p: SnapshotProject): 'center' | 'left' | 'right' {
  if (p.slug === 'carousel-post-for-book-store') return 'right'
  return p.discipline === 'development' && p.cover && p.cover.width / p.cover.height >= 1.7 ? 'left' : 'center'
}

async function upload(payload: PayloadInstance, p: SnapshotProject, src: string, alt: string): Promise<string> {
  const name = `${p.source}-${p.slug}-${path.basename(src)}`
  const data = await fs.readFile(path.join(SYNC_DIR, src))
  const file = { name, data, size: data.length, mimetype: MIME[path.extname(src)] }

  const { docs } = await payload.find({ collection: 'media', where: { filename: { equals: name } }, limit: 1, locale: 'ar' })
  const existing = docs[0]
  if (!existing) return String((await payload.create({ collection: 'media', locale: 'ar', data: { alt }, file })).id)
  if (existing.filesize !== data.length) {
    await payload.update({ collection: 'media', id: existing.id, locale: 'ar', data: { alt }, file, overwriteExistingFiles: true })
  }
  return String(existing.id)
}

async function findExisting(payload: PayloadInstance, p: SnapshotProject) {
  const { docs } = await payload.find({
    collection: 'projects',
    where: { or: [{ syncId: { equals: p.id } }, { slug: { equals: p.slug } }] },
    limit: 2,
    depth: 0,
  })
  return docs.find((d) => d.syncId === p.id) ?? docs[0]
}

async function importProject(payload: PayloadInstance, p: SnapshotProject): Promise<'created' | 'updated' | 'locked' | 'no cover'> {
  if (!p.cover) return 'no cover'
  const existing = await findExisting(payload, p)
  if (existing?.syncLocked) return 'locked'

  const coverImage = await upload(payload, p, p.cover.src, p.cover.alt)
  const ogImage = p.og ? await upload(payload, p, p.og, p.cover.alt) : undefined
  const gallery: { id: string; image: string; caption?: string }[] = []
  for (const [i, shot] of p.gallery.entries()) {
    gallery.push({ id: `shot-${i + 1}`, image: await upload(payload, p, shot.src, shot.alt), caption: shot.caption })
  }

  const shared = {
    slug: p.slug,
    syncId: p.id,
    discipline: p.discipline,
    client: p.company || null,
    tags: p.tags,
    coverImage,
    coverPosition: coverPosition(p),
    showCover: !p.coverInGallery,
    ogImage,
    featured: p.featured,
    order: p.order,
  }
  const localized = (locale: Locale) => ({
    title: inLocale(p.title, locale),
    summary: inLocale(p.summary, locale),
    description: htmlToText(inLocale(p.body, locale)),
    category: inLocale(p.category, locale),
    period: inLocale(p.period, locale),
    sourceUrl: p.sourceUrl.replace('/ar/projects/', `/${locale}/projects/`),
  })

  const arabic = { ...shared, ...localized('ar'), gallery }
  const doc = existing
    ? await payload.update({ collection: 'projects', id: existing.id, locale: 'ar', data: arabic })
    : await payload.create({ collection: 'projects', locale: 'ar', data: arabic })
  for (const locale of LOCALES.filter((l) => l !== 'ar')) {
    await payload.update({ collection: 'projects', id: doc.id, locale, data: localized(locale) })
  }
  return existing ? 'updated' : 'created'
}

async function main() {
  const projects = JSON.parse(await fs.readFile(path.join(SYNC_DIR, 'data/projects.json'), 'utf8')) as SnapshotProject[]
  const payload = await getPayload({ config })

  for (const [i, p] of projects.entries()) {
    console.log(`[${i + 1}/${projects.length}] ${p.slug}: ${await importProject(payload, p)}`)
  }

  const ids = new Set(projects.map((p) => p.id))
  const { docs } = await payload.find({ collection: 'projects', pagination: false, depth: 0 })
  const gone = docs.filter((d) => d.syncId && !ids.has(d.syncId)).map((d) => d.slug)
  if (gone.length) console.log(`No longer in the sources (kept; delete them in /admin if you want): ${gone.join(', ')}`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
