import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { HOME_CONTENT, type HomeContent } from '@/content/home'
import { SITE_CONTENT, type NavItem } from '@/content/site'
import type { Locale } from '@/i18n/locales'
import { mediaImage, normalizeUrl, type ImageData } from './payload-helpers'

export interface SiteData {
  siteName: string
  nav: NavItem[]
  tagline: string
  socials: { key: 'instagram' | 'linkedin' | 'whatsapp'; href: string }[]
}

export interface HomeData extends HomeContent {
  images: { hero?: ImageData; ai?: ImageData; vibe?: ImageData }
}

type Cms<T> = { [K in keyof T]?: unknown } | null | undefined

/** CMS values win; a field that is empty in Payload shows the approved default of the same locale. */
function merge<T extends object>(defaults: T, cms: Cms<T>): T {
  if (!cms) return defaults
  const entries = Object.entries(defaults).map(([key, fallback]) => {
    const value = cms[key as keyof T]
    if (Array.isArray(fallback)) return [key, mergeRows(fallback, value)]
    return [key, typeof value === 'string' && value.trim() ? value : fallback]
  })
  return Object.fromEntries(entries) as T
}

function mergeRows<T extends object>(defaults: T[], rows: unknown): T[] {
  if (!Array.isArray(rows) || !rows.length) return defaults
  const blank = Object.fromEntries(Object.keys(defaults[0]).map((key) => [key, ''])) as T
  return rows.map((row: Cms<T>, i) => merge(defaults[i] ?? blank, row))
}

export const getSiteData = cache(async (locale: Locale): Promise<SiteData> => {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'site-settings', locale })
  const defaults = SITE_CONTENT[locale]
  const whatsapp = settings.contact?.whatsapp?.replace(/\D/g, '')
  const links = {
    instagram: normalizeUrl(settings.socials?.instagram),
    linkedin: normalizeUrl(settings.socials?.linkedin),
    whatsapp: whatsapp ? `https://wa.me/${whatsapp}` : undefined,
  }

  return {
    siteName: settings.siteName || 'M Creative',
    nav: settings.headerNav?.length ? settings.headerNav.map(({ label, href }) => ({ label, href })) : defaults.nav,
    tagline: settings.footerTagline || defaults.tagline,
    socials: (['instagram', 'linkedin', 'whatsapp'] as const).flatMap((key) => {
      const href = links[key]
      return href ? [{ key, href }] : []
    }),
  }
})

export const getHomeData = cache(async (locale: Locale): Promise<HomeData> => {
  const payload = await getPayload({ config })
  // No locale fallback: an untranslated field takes the default of its own language, not the Arabic text.
  const home = await payload.findGlobal({ slug: 'homepage', locale, fallbackLocale: false })
  const defaults = HOME_CONTENT[locale]

  return {
    seo: merge(defaults.seo, home.seo),
    hero: merge(defaults.hero, home.heroSection),
    partner: merge(defaults.partner, home.partnerSection),
    ai: merge(defaults.ai, home.aiSection),
    vibe: merge(defaults.vibe, home.vibeSection),
    work: merge(defaults.work, home.workSection),
    how: merge(defaults.how, home.howSection),
    contact: merge(defaults.contact, home.contactSection),
    images: {
      hero: mediaImage(home.heroSection?.image, 'full'),
      ai: mediaImage(home.aiSection?.image, 'full'),
      vibe: mediaImage(home.vibeSection?.image, 'full'),
    },
  }
})
