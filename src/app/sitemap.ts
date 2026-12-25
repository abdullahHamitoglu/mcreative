import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'
import { LOCALES, type Locale } from '@/i18n/locales'
import { completeLocales, publishedWhere } from '@/lib/articles'
import { siteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'

const PAGES = ['', '/projects', '/services', '/offers', '/markets', '/about', '/articles', '/privacy', '/terms']

type Entry = MetadataRoute.Sitemap[number]

/** One entry per language, each pointing to the other languages the page exists in. */
function entries(path: string, locales: readonly Locale[], lastModified?: string | Date): Entry[] {
  const base = siteUrl()
  const url = (l: Locale) => new URL(`/${l}${path}`, base).href
  return locales.map((l) => ({
    url: url(l),
    lastModified,
    alternates: { languages: Object.fromEntries(locales.map((other) => [other, url(other)])) },
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config })
  const [projects, articles] = await Promise.all([
    payload.find({ collection: 'projects', pagination: false, depth: 0, select: { slug: true, updatedAt: true } }),
    // `locale: 'all'` shows which languages an article really has; a draft never reaches the list.
    payload.find({
      collection: 'articles',
      where: publishedWhere(),
      pagination: false,
      depth: 0,
      locale: 'all',
      fallbackLocale: false,
      select: { slug: true, title: true, excerpt: true, content: true, updatedAt: true },
    }),
  ])

  return [
    ...PAGES.flatMap((path) => entries(path, LOCALES)),
    ...projects.docs.flatMap((doc) => entries(`/projects/${doc.slug}`, LOCALES, doc.updatedAt)),
    ...articles.docs.flatMap((doc) => entries(`/articles/${doc.slug}`, completeLocales(doc as unknown as Parameters<typeof completeLocales>[0]), doc.updatedAt)),
  ]
}
