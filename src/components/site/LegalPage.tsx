import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LEGAL_CONTENT, LEGAL_UPDATED } from '@/content/legal'
import { isLocale, type Locale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'
import { ArticleMarkdown } from './ArticleMarkdown'
import { PageHead } from './PageHead'
import { PageShell } from './PageShell'

type LegalKey = 'privacy' | 'terms'

const DATE_LOCALE: Record<Locale, string> = { ar: 'ar-u-nu-latn', en: 'en-GB', tr: 'tr-TR' }

const formatDate = (locale: Locale) =>
  new Intl.DateTimeFormat(DATE_LOCALE[locale], { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(LEGAL_UPDATED))

export function legalMetadata(locale: string, page: LegalKey): Metadata {
  if (!isLocale(locale)) return {}
  const { title, metaDescription } = LEGAL_CONTENT[locale][page]
  return pageMetadata({ locale, path: `/${page}`, title, description: metaDescription })
}

/** Privacy policy and terms of use: the same reading column as the articles. */
export function LegalPage({ locale, page }: { locale: string; page: LegalKey }) {
  if (!isLocale(locale)) notFound()
  const content = LEGAL_CONTENT[locale]
  const { title, subtitle, body } = content[page]

  return (
    <PageShell locale={locale} path={`/${page}`}>
      <PageHead eyebrow={content.eyebrow} title={title} subtitle={subtitle} />
      <section className="sec light art-sec">
        <div className="container">
          <div className="art-body">
            <p className="art-meta">
              <span>
                {content.updatedLabel}: <time dateTime={LEGAL_UPDATED}>{formatDate(locale)}</time>
              </span>
            </p>
            <div className="art-text">
              <ArticleMarkdown locale={locale}>{body}</ArticleMarkdown>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  )
}
