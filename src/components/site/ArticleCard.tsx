import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import { formatDate, readingTimeLabel, type ArticleCardData } from '@/lib/articles'

export function ArticleMeta({ article, locale, dict }: { article: Pick<ArticleCardData, 'publishedAt' | 'readingTime'>; locale: Locale; dict: Dictionary['articles'] }) {
  return (
    <p className="art-meta">
      {article.publishedAt && <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, locale)}</time>}
      {article.publishedAt && <span aria-hidden="true">·</span>}
      <span>{readingTimeLabel(dict.readingTime, article.readingTime, locale)}</span>
    </p>
  )
}

export function ArticleCard({ article, index, locale, dict }: { article: ArticleCardData; index: number; locale: Locale; dict: Dictionary['articles'] }) {
  const { cover } = article
  return (
    <article className="proj-card art-card reveal" style={{ '--i': index % 3 } as CSSProperties}>
      <Link className="proj-link" href={`/${locale}/articles/${article.slug}`}>
        {cover ? (
          <div className="proj-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover.url} width={cover.width} height={cover.height} alt={cover.alt} loading="lazy" decoding="async" />
          </div>
        ) : (
          <div className="proj-media empty" aria-hidden="true" />
        )}
        <div className="proj-body">
          <div className="proj-meta">
            <span className="badge">{dict.categories[article.category]}</span>
          </div>
          <h3 className="art-card-title">{article.title}</h3>
          <p className="art-card-excerpt">{article.excerpt}</p>
          <ArticleMeta article={article} locale={locale} dict={dict} />
        </div>
      </Link>
    </article>
  )
}
