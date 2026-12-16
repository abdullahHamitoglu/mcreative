import type { Metadata } from 'next'
import { LOCALES, type Locale } from '@/i18n/locales'

const OG_LOCALE: Record<Locale, string> = { ar: 'ar_AR', en: 'en_US', tr: 'tr_TR' }
const DEFAULT_OG = { url: '/assets/brand/og-image.jpg', width: 1200, height: 630 }

/** `path` is the page path without the locale prefix: '' for home, '/projects', … */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  image,
  type = 'website',
  locales = LOCALES,
  noindex = false,
}: {
  locale: Locale
  path: string
  title: string
  description: string
  image?: { url: string; width?: number; height?: number }
  type?: 'website' | 'article'
  /** The languages this page exists in (hreflang). */
  locales?: readonly Locale[]
  noindex?: boolean
}): Metadata {
  return {
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    title: path ? `${title} — M Creative` : title,
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])),
    },
    openGraph: {
      type,
      locale: OG_LOCALE[locale],
      siteName: 'M Creative',
      title: path ? `${title} — M Creative` : title,
      description,
      url: `/${locale}${path}`,
      images: [image ?? DEFAULT_OG],
    },
    twitter: { card: 'summary_large_image' },
  }
}
