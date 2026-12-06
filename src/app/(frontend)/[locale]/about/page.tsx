import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { PageHead } from '@/components/site/PageHead'
import { PageShell } from '@/components/site/PageShell'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale, type Locale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'
import { mediaImage, rowId } from '@/lib/payload-helpers'
import { metaDescription, paragraphs } from '@/lib/text'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

async function getAbout(locale: Locale) {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'about-page', locale })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const about = await getAbout(locale)
  return pageMetadata({
    locale,
    path: '/about',
    title: about.heroTitle || getDictionary(locale).about.eyebrow,
    description: metaDescription(about.heroSubtitle || about.story || ''),
  })
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dict = getDictionary(locale).about
  const about = await getAbout(locale)

  const image = mediaImage(about.heroImage, 'full')
  const story = paragraphs(about.story || '')
  const process = about.process ?? []
  const founders = about.founders ?? []
  const delay = (i: number) => ({ '--i': i }) as CSSProperties

  return (
    <PageShell locale={locale} path="/about">
      <PageHead eyebrow={dict.eyebrow} title={about.heroTitle || dict.eyebrow} subtitle={about.heroSubtitle ?? undefined} />

      {(image || story.length > 0) && (
        <section className="sec light">
          <div className="container stack">
            {image && (
              <figure className="shot reveal">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} width={image.width} height={image.height} alt={image.alt} decoding="async" />
              </figure>
            )}
            <div className="prose reveal">
              {story.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {process.length > 0 && (
        <section className="sec dark">
          <div className="container stack">
            <div className="sec-head reveal">
              <span className="eyebrow">{dict.process}</span>
              <h2>{about.processIntro?.title}</h2>
              {about.processIntro?.description && <p className="sub">{about.processIntro.description}</p>}
            </div>
            <div className="cards c3">
              {process.map((step, i) => (
                <article key={rowId(step.id, 'process', i)} className="card-dark reveal" style={delay(i)}>
                  <span className="eyebrow">{step.stepLabel}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {founders.length > 0 && (
        <section className="sec light">
          <div className="container stack">
            <div className="sec-head reveal">
              <span className="eyebrow">{dict.foundersEyebrow}</span>
              <h2>{dict.foundersTitle}</h2>
            </div>
            <div className="cards c2">
              {founders.map((founder, i) => {
                const photo = mediaImage(founder.photo, 'thumbnail')
                return (
                  <article key={rowId(founder.id, 'founder', i)} className="card-light reveal" style={delay(i)}>
                    <div className="founder">
                      {photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.url} width={photo.width} height={photo.height} alt="" loading="lazy" decoding="async" />
                      )}
                      <div>
                        <h3>{founder.name}</h3>
                        <p className="founder-role">{founder.role}</p>
                      </div>
                    </div>
                    {founder.bio && <p>{founder.bio}</p>}
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </PageShell>
  )
}
