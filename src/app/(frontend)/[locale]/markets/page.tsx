import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { PageHead } from '@/components/site/PageHead'
import { PageShell } from '@/components/site/PageShell'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const dict = getDictionary(locale).markets
  return pageMetadata({ locale, path: '/markets', title: dict.eyebrow, description: dict.description })
}

export default async function MarketsPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dict = getDictionary(locale).markets

  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'markets', sort: 'order', pagination: false, locale })

  return (
    <PageShell locale={locale} path="/markets">
      <PageHead eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.description} />
      <section className="sec light">
        <div className="container">
          <div className="cards c2">
            {docs.map((market, i) => (
              <article key={market.id} className="card-light reveal" style={{ '--i': i % 2 } as CSSProperties}>
                <span className="badge">{market.stage}</span>
                <h2 className="card-title">{market.title}</h2>
                <p>{market.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  )
}
