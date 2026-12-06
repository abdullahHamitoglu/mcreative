import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { SERVICE_ICONS } from '@/components/site/icons'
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
  const dict = getDictionary(locale).services
  return pageMetadata({ locale, path: '/services', title: dict.eyebrow, description: dict.description })
}

export default async function ServicesPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dict = getDictionary(locale).services

  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'services', sort: 'order', pagination: false, locale })

  return (
    <PageShell locale={locale} path="/services">
      <PageHead eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.description} />
      <section className="sec light">
        <div className="container">
          <div className="cards c2">
            {docs.map((service, i) => (
              <article key={service.id} className="card-light reveal" style={{ '--i': i % 2 } as CSSProperties}>
                <div className="icon-box">{SERVICE_ICONS[service.icon ?? 'strategy']}</div>
                <h2 className="card-title">{service.title}</h2>
                <p>{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  )
}
