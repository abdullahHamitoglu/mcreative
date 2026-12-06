import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { CheckIcon } from '@/components/site/icons'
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
  const dict = getDictionary(locale).offers
  return pageMetadata({ locale, path: '/offers', title: dict.eyebrow, description: dict.description })
}

export default async function OffersPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dict = getDictionary(locale).offers

  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'offers', sort: 'order', pagination: false, locale })

  return (
    <PageShell locale={locale} path="/offers">
      <PageHead eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.description} />
      <section className="sec light">
        <div className="container">
          <div className="cards c3">
            {docs.map((offer, i) => (
              <article key={offer.id} className="card-light reveal" style={{ '--i': i % 3 } as CSSProperties}>
                <span className="step-num">{offer.index}</span>
                <h2 className="card-title">{offer.title}</h2>
                <p>{offer.whatBuys}</p>
                <div className="card-note">
                  <span className="check" aria-hidden="true">
                    <CheckIcon />
                  </span>
                  <span>{offer.scopeNote}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  )
}
