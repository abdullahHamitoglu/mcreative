import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { ArticleCard } from '@/components/site/ArticleCard'
import { CtaLink } from '@/components/site/CtaLink'
import { PageShell } from '@/components/site/PageShell'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale, isRtl } from '@/i18n/locales'
import { ARTICLE_CATEGORIES, isArticleCategory } from '@/lib/article-types'
import { PAGE_SIZE, toCard, visibleWhere } from '@/lib/articles'
import { pageMetadata } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ category?: string | string[]; page?: string | string[] }>
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const dict = getDictionary(locale).articles
  return pageMetadata({ locale, path: '/articles', title: dict.nav, description: dict.metaDescription })
}

export default async function ArticlesPage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const query = await searchParams
  const dict = getDictionary(locale).articles
  const payload = await getPayload({ config })

  // Only categories that have a published article in this language get a chip.
  const published = await payload.find({
    collection: 'articles',
    where: visibleWhere(),
    pagination: false,
    depth: 0,
    select: { category: true },
    locale,
    fallbackLocale: false,
  })
  const counts = new Map<string, number>()
  published.docs.forEach((doc) => counts.set(doc.category, (counts.get(doc.category) ?? 0) + 1))
  const categories = ARTICLE_CATEGORIES.filter((key) => counts.has(key))

  const requested = first(query.category)
  const category = isArticleCategory(requested) && counts.has(requested) ? requested : undefined
  const pageNumber = Math.max(1, Math.floor(Number(first(query.page))) || 1)

  const { docs, totalPages, page } = await payload.find({
    collection: 'articles',
    where: visibleWhere(category ? { category: { equals: category } } : undefined),
    sort: ['-publishedAt', 'slug'],
    limit: PAGE_SIZE,
    page: pageNumber,
    depth: 1,
    locale,
    fallbackLocale: false,
  })
  const cards = docs.map(toCard)

  const href = (opts: { category?: string; page?: number }) => {
    const params = new URLSearchParams()
    if (opts.category) params.set('category', opts.category)
    if (opts.page && opts.page > 1) params.set('page', String(opts.page))
    const search = params.toString()
    return `/${locale}/articles${search ? `?${search}` : ''}`
  }
  const arrows = isRtl(locale) ? { previous: '→', next: '←' } : { previous: '←', next: '→' }

  return (
    <PageShell locale={locale} path="/articles">
      <section className="sec dark page-head">
        <div className="container">
          <div className="copy tight">
            <span className="eyebrow">{dict.eyebrow}</span>
            <h1 className="on-dark page-title">{dict.title}</h1>
            <p className="sub">{dict.subtitle}</p>
            {categories.length > 0 && (
              <nav className="filter art-filter" aria-label={dict.filterLabel}>
                {[undefined, ...categories].map((key) => (
                  <Link key={key ?? 'all'} className="chip" href={href({ category: key })} aria-current={key === category ? 'true' : undefined}>
                    {key ? dict.categories[key] : dict.all}
                    <span className="chip-n num">{key ? counts.get(key) : published.docs.length}</span>
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </section>
      <section className="sec light">
        <div className="container stack">
          {cards.length > 0 ? (
            <>
              <div className="proj-grid">
                {cards.map((article, i) => (
                  <ArticleCard key={article.slug} article={article} index={i} locale={locale} dict={dict} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav className="art-pager" aria-label={dict.pagination}>
                  {page && page > 1 ? (
                    <Link className="btn btn-dark" href={href({ category, page: page - 1 })} rel="prev">
                      <span aria-hidden="true">{arrows.previous}</span> {dict.previous}
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="art-pager-n num">{dict.pageOf.replace('{page}', String(page)).replace('{total}', String(totalPages))}</span>
                  {page && page < totalPages ? (
                    <Link className="btn btn-dark" href={href({ category, page: page + 1 })} rel="next">
                      {dict.next} <span aria-hidden="true">{arrows.next}</span>
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          ) : (
            <div className="art-empty reveal">
              <p className="p">{dict.empty}</p>
              <div className="btn-row">
                <CtaLink href={`/${locale}#contact`} topic="idea" className="btn btn-primary">
                  {dict.emptyCta}
                </CtaLink>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  )
}
