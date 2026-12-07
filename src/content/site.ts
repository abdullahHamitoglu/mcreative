import type { Locale } from '../i18n/locales'

export interface NavItem {
  label: string
  /** "#section" = a section of the home page; "/path" = a page. Never includes the locale prefix. */
  href: string
}

export interface SiteContent {
  nav: NavItem[]
  tagline: string
}

export const SITE_DOMAIN = 'mcreative.agency'

const HREFS = ['#partner', '#ai', '#vibe', '#work', '/articles', '#how']
const nav = (labels: string[]): NavItem[] => HREFS.map((href, i) => ({ href, label: labels[i] }))

/** Seed data and fallback for Site Settings, see `content/home.ts`. */
export const SITE_CONTENT: Record<Locale, SiteContent> = {
  ar: {
    nav: nav(['شريك النجاح', 'الذكاء الاصطناعي', 'Vibe Coding', 'أعمالنا', 'مقالات', 'كيف نعمل معك']),
    tagline: 'شركاء في النجاح',
  },
  en: {
    nav: nav(['Success partner', 'AI', 'Vibe Coding', 'Our work', 'Articles', 'How we work']),
    tagline: 'Partners in success',
  },
  tr: {
    nav: nav(['Başarı ortağı', 'Yapay zekâ', 'Vibe Coding', 'İşlerimiz', 'Makaleler', 'Nasıl çalışıyoruz']),
    tagline: 'Başarıda ortağınız',
  },
}
