import { cache } from 'react'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { ArticleMeta, ArticleCard } from '@/components/site/ArticleCard'
import { ArticleBlocks } from '@/components/site/ArticleBlocks'
import { CtaButtons } from '@/components/site/ArticleCta'
import { ContactForm } from '@/components/site/ContactForm'
import { PageShell } from '@/components/site/PageShell'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale, isRtl, type Locale } from '@/i18n/locales'
import { isArticleCategory } from '@/lib/article-types'
import { completeLocales, isComplete, prepareBlocks, toCard, visibleWhere } from '@/lib/articles'
import { articleSource } from '@/lib/inquiry'
import { pageMetadata } from '@/lib/metadata'
import { mediaImage } from '@/lib/payload-helpers'
import { getHomeData, getSiteData } from '@/lib/site-data'
import { siteUrl } from '@/lib/site-url'
import { metaDescription } from '@/lib/text'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<{ preview?: string | string[] }>
}

const RELATED_COUNT = 3

/** A signed-in Payload user may see drafts through ?preview=1. Anyone else gets the normal rules. */
const canPreview = cache(async (): Promise<boolean> => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return Boolean(user)
})

const wantsPreview = async (searchParams: Props['searchParams']) => {
  const value = (await searchParams).preview
  return (Array.isArray(value) ? value[0] : value) === '1'
}

const getArticle = cache(async (slug: string, locale: Locale, preview: boolean) => {
  const payload = await getPayload({ config })
  const slugWhere = { slug: { equals: slug } }
  const where = preview ? slugWhere : visibleWhere(slugWhere)
  const { docs } = await payload.find({ collection: 'articles', where, limit: 1, depth: 2, locale, fallbackLocale: false })
  const doc = docs[0]
  return doc && isComplete(doc) ? doc : null
})

/** The languages in which this article is complete: only these get an hreflang and a switcher entry. */
const getLocales = cache(async (slug: string, preview: boolean): Promise<Locale[]> => {
  const payload = await getPayload({ config })
  const slugWhere = { slug: { equals: slug } }
  const { docs } = await payload.find({
    collection: 'articles',
    where: preview ? slugWhere : visibleWhere(slugWhere),
    limit: 1,
    depth: 0,
    select: { title: true, excerpt: true, content: true },
    locale: 'all',
    fallbackLocale: false,
  })
  return completeLocales(docs[0] as unknown as Parameters<typeof completeLocales>[0])
})

async function resolve(params: Props['params'], searchParams: Props['searchParams']) {
  const { locale, slug } = await params
  if (!isLocale(locale)) return null
  const preview = (await wantsPreview(searchParams)) && (await canPreview())
  const doc = await getArticle(slug, locale, preview)
  return doc ? { locale, slug, preview, doc } : { locale, slug, preview, doc: null }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const found = await resolve(params, searchParams)
  if (!found) return {}
  const { locale, slug, preview, doc } = found
  if (!doc) return { title: getDictionary(locale).notFound.title }
  const locales = await getLocales(slug, preview)
  return pageMetadata({
    locale,
    path: `/articles/${doc.slug}`,
    title: doc.seo?.metaTitle?.trim() || doc.title,
    description: metaDescription(doc.seo?.metaDescription?.trim() || doc.excerpt, 160),
    image: mediaImage(doc.seo?.ogImage) ?? mediaImage(doc.coverImage, 'full'),
    type: 'article',
    locales,
    noindex: preview,
  })
}

/** JSON-LD goes into a script tag: "<" is escaped so that text cannot close the tag. */
const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c')

export default async function ArticlePage({ params, searchParams }: Props) {
  const found = await resolve(params, searchParams)
  if (!found?.doc) notFound()
  const { locale, slug, preview, doc } = found

  const dict = getDictionary(locale).articles
  const payload = await getPayload({ config })
  const category = isArticleCategory(doc.category) ? doc.category : 'branding'
  const card = toCard(doc)
  const { blocks, headings } = prepareBlocks(doc.content)

  const [site, home, locales, sameCategory, latest] = await Promise.all([
    getSiteData(locale),
    getHomeData(locale),
    getLocales(slug, preview),
    payload.find({
      collection: 'articles',
      where: visibleWhere({ and: [{ category: { equals: category } }, { slug: { not_equals: slug } }] }),
      sort: ['-publishedAt', 'slug'],
      limit: RELATED_COUNT,
      depth: 1,
      locale,
      fallbackLocale: false,
    }),
    payload.find({
      collection: 'articles',
      where: visibleWhere({ slug: { not_equals: slug } }),
      sort: ['-publishedAt', 'slug'],
      limit: RELATED_COUNT,
      depth: 1,
      locale,
      fallbackLocale: false,
    }),
  ])
  const related = [...sameCategory.docs, ...latest.docs.filter((d) => !sameCategory.docs.some((s) => s.id === d.id))].slice(0, RELATED_COUNT).map(toCard)

  const whatsapp = site.socials.find((s) => s.key === 'whatsapp')?.href.replace(/\D/g, '')
  const cta = { locale, dict, whatsapp, articleTitle: doc.title }
  const cover = mediaImage(doc.coverImage, 'full')
  const endCta = doc.endCta
  const service = typeof doc.relatedService === 'object' && doc.relatedService?.title ? doc.relatedService : null
  const offer = typeof doc.relatedOffer === 'object' && doc.relatedOffer?.title ? doc.relatedOffer : null
  const base = siteUrl()

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: doc.title,
    description: doc.excerpt,
    inLanguage: locale,
    datePublished: doc.publishedAt ?? doc.createdAt,
    dateModified: doc.updatedAt,
    image: cover ? [new URL(cover.url, base).href] : undefined,
    mainEntityOfPage: new URL(`/${locale}/articles/${doc.slug}`, base).href,
    publisher: { '@type': 'Organization', name: 'M Creative', url: base.href, logo: { '@type': 'ImageObject', url: new URL('/assets/brand/favicon-32.png', base).href } },
  }
  const crumbsLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'M Creative', item: new URL(`/${locale}`, base).href },
      { '@type': 'ListItem', position: 2, name: dict.nav, item: new URL(`/${locale}/articles`, base).href },
      { '@type': 'ListItem', position: 3, name: doc.title, item: new URL(`/${locale}/articles/${doc.slug}`, base).href },
    ],
  }

  const toc =
    headings.length >= 3 ? (
      <ol>
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`}>{text}</a>
          </li>
        ))}
      </ol>
    ) : null

  return (
    <PageShell locale={locale} path={`/articles/${doc.slug}`} availableLocales={locales.length ? locales : undefined}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbsLd) }} />

      <section className="sec dark page-head art-head">
        <div className="container">
          <div className="copy tight">
            <Link className="crumb" href={`/${locale}/articles`}>
              <span aria-hidden="true">{isRtl(locale) ? '→' : '←'}</span> {dict.backToAll}
            </Link>
            <div className="proj-meta on-dark-meta">
              <span className="badge badge-dark">{dict.categories[category]}</span>
              {doc.status !== 'published' && <span className="badge badge-draft">{dict.draftNotice}</span>}
            </div>
            <h1 className="on-dark page-title">{doc.title}</h1>
            <p className="sub lead">{doc.excerpt}</p>
            <div className="art-meta-dark">
              <ArticleMeta article={card} locale={locale} dict={dict} />
            </div>
          </div>
        </div>
      </section>

      <section className="sec light art-sec">
        <div className="container stack">
          {cover && (
            <figure className="art-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover.url} width={cover.width} height={cover.height} alt={cover.alt} decoding="async" fetchPriority="high" />
            </figure>
          )}
          <div className={`art-layout${toc ? ' has-toc' : ''}`}>
            {toc && (
              <>
                <details className="art-toc art-toc--mobile">
                  <summary>{dict.tocTitle}</summary>
                  {toc}
                </details>
                <nav className="art-toc art-toc--side" aria-label={dict.tocTitle}>
                  <p className="art-toc-title">{dict.tocTitle}</p>
                  {toc}
                </nav>
              </>
            )}
            <div className="art-main">
              <ArticleBlocks blocks={blocks} {...cta} />
            </div>
          </div>
        </div>
      </section>

      {endCta?.enabled !== false && (
        <section className="sec blue art-help">
          <div className="container">
            <div className="copy tight">
              <h2 className="on-dark">{endCta?.heading?.trim() || dict.ctaHeading}</h2>
              <p className="sub">{endCta?.text?.trim() || dict.ctaText}</p>
              <CtaButtons data={endCta} {...cta} />
              {(service || offer) && (
                <div className="art-related-cards">
                  {service && (
                    <Link className="art-related" href={`/${locale}/services`}>
                      <span className="art-related-label">{dict.relatedServiceLabel}</span>
                      <strong>{service.title}</strong>
                      <span className="art-related-more">{dict.relatedService} <span aria-hidden="true">{isRtl(locale) ? '←' : '→'}</span></span>
                    </Link>
                  )}
                  {offer && (
                    <Link className="art-related" href={`/${locale}/offers`}>
                      <span className="art-related-label">{dict.relatedOfferLabel}</span>
                      <strong>{offer.title}</strong>
                      <span className="art-related-more">{dict.relatedOffer} <span aria-hidden="true">{isRtl(locale) ? '←' : '→'}</span></span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section id="contact" className="sec dark art-form">
        <div className="container two-col" style={{ alignItems: 'start' }}>
          <div className="copy span5 reveal">
            <span className="eyebrow">{dict.formEyebrow}</span>
            <h2 className="on-dark">{dict.formTitle}</h2>
            <p className="sub">{dict.formSubtitle}</p>
          </div>
          <div className="span7 reveal">
            <ContactForm dict={getDictionary(locale).form} locale={locale} price={home.vibe.price} defaultTopic="help" source={articleSource(doc.slug)} />
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="sec light art-more">
          <div className="container stack">
            <h2 className="art-more-title">{dict.relatedTitle}</h2>
            <div className="proj-grid">
              {related.map((article, i) => (
                <ArticleCard key={article.slug} article={article} index={i} locale={locale} dict={dict} />
              ))}
            </div>
          </div>
        </section>
      )}
    </PageShell>
  )
}
