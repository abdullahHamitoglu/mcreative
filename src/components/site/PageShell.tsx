import type { ReactNode } from 'react'
import { SITE_DOMAIN } from '@/content/site'
import { getDictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import { resolveNav } from '@/lib/nav'
import { getSiteData, type SiteData } from '@/lib/site-data'
import { Header } from './Header'
import { RevealObserver } from './RevealObserver'

const SOCIAL_LABELS = { instagram: 'Instagram', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' } as const

function Footer({ site }: { site: SiteData }) {
  return (
    <footer className="footer">
      <div className="container footer-in">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/brand/logo-on-dark.svg" width={145} height={28} alt={site.siteName} />
          <span>{site.tagline}</span>
        </div>
        {site.socials.length > 0 && (
          <ul className="footer-social">
            {site.socials.map(({ key, href }) => (
              <li key={key}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="latin">
                  {SOCIAL_LABELS[key]}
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
export async function PageShell({ locale, path, children }: { locale: Locale; path: string; children: ReactNode }) {
  const site = await getSiteData(locale)
  const dict = getDictionary(locale).shell
  const isHome = path === ''

  return (
    <>
      <a className="skip-link" href="#main">
        {dict.skipToContent}
      </a>
      <Header nav={resolveNav(site.nav, locale, isHome, path)} locale={locale} isHome={isHome} dict={dict} />
      <main id="main">{children}</main>
      <Footer site={site} />
      <RevealObserver key={path} />
    </>
  )
}
