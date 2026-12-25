import type { ReactNode } from 'react'
import Link from 'next/link'
import { LEGAL_CONTENT } from '@/content/legal'
import { SITE_DOMAIN } from '@/content/site'
import { getDictionary, type Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import { resolveNav } from '@/lib/nav'
import { getSiteData, type SiteData } from '@/lib/site-data'
import { Header } from './Header'
import { SOCIAL_ICONS, SOCIAL_LABELS } from './icons'
import { RevealObserver } from './RevealObserver'

function Footer({ site, locale, dict }: { site: SiteData; locale: Locale; dict: Dictionary['articles'] }) {
  return (
    <footer className="footer">
      <div className="container footer-in">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/brand/logo-on-dark.svg" width={145} height={28} alt={site.siteName} />
          <span>{site.tagline}</span>
        </div>
        <ul className="footer-links">
          <li>
            <Link href={`/${locale}/articles`}>{dict.nav}</Link>
          </li>
          {(['privacy', 'terms'] as const).map((page) => (
            <li key={page}>
              <Link href={`/${locale}/${page}`}>{LEGAL_CONTENT[locale][page].title}</Link>
            </li>
          ))}
        </ul>
        {site.socials.length > 0 && (
          <ul className="footer-social">
            {site.socials.map(({ key, href }) => (
              <li key={key}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="latin">
                  {SOCIAL_ICONS[key]}
                  <span>{SOCIAL_LABELS[key]}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <span className="domain">{SITE_DOMAIN}</span>
      </div>
    </footer>
  )
}

/** Header, footer and page behaviour shared by every page. `path` is the page path without the locale. */
export async function PageShell({
  locale,
  path,
  children,
  availableLocales,
}: {
  locale: Locale
  path: string
  children: ReactNode
  /** The languages the switcher offers: a page that exists in some languages only (an article) lists those. */
  availableLocales?: readonly Locale[]
}) {
  const site = await getSiteData(locale)
  const dict = getDictionary(locale).shell
  const isHome = path === ''

  return (
    <>
      <a className="skip-link" href="#main">
        {dict.skipToContent}
      </a>
      <Header nav={resolveNav(site.nav, locale, isHome, path)} socials={site.socials} locale={locale} isHome={isHome} dict={dict} availableLocales={availableLocales} />
      <main id="main">{children}</main>
      <Footer site={site} locale={locale} dict={getDictionary(locale).articles} />
      <RevealObserver key={path} />
    </>
  )
}
