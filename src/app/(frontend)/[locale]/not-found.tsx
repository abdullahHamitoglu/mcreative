'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { getDictionary } from '@/i18n/dictionary'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

// A client component because Next.js does not pass `params` to not-found.tsx.
export default function NotFound() {
  const param = useParams<{ locale?: string }>()?.locale ?? ''
  const locale = isLocale(param) ? param : DEFAULT_LOCALE
  const dict = getDictionary(locale).notFound

  return (
    <main id="main" className="sec dark page-head not-found">
      <div className="container">
        <div className="copy tight">
          <span className="eyebrow">404</span>
          <h1 className="on-dark page-title">{dict.title}</h1>
          <p className="sub">{dict.description}</p>
          <div className="btn-row">
            <Link href={`/${locale}`} className="btn btn-primary">
              {dict.backHome}
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
