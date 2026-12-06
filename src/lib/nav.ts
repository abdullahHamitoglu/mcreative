import type { NavItem } from '@/content/site'
import type { Locale } from '@/i18n/locales'

export interface NavLink extends NavItem {
  /** Home-page section tracked while scrolling. */
  section?: string
  current?: boolean
}

/** Turns CMS hrefs into real ones: sections are anchors on the home page and links back to it elsewhere. */
export function resolveNav(items: readonly NavItem[], locale: Locale, isHome: boolean, path: string): NavLink[] {
  return items.map(({ label, href }) => {
    if (!href.startsWith('#')) return { label, href: `/${locale}${href}`, current: path === href || path.startsWith(`${href}/`) }
    if (isHome) return { label, href, section: href.slice(1) }
    if (href === '#work') return { label, href: `/${locale}/projects`, current: path.startsWith('/projects') }
    return { label, href: `/${locale}${href}` }
  })
}
