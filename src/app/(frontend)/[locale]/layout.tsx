import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import { Montserrat } from 'next/font/google'
import { notFound } from 'next/navigation'
import { LOCALES, isLocale, isRtl } from '@/i18n/locales'
import { siteUrl } from '@/lib/metadata'
import '../globals.css'

// Loew's web files have no ğ / ş / İ, so Turkish uses one complete font instead of mixed letters.
const montserrat = Montserrat({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-tr',
  display: 'swap',
  weight: ['400', '500', '700'],
  preload: false,
})

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  icons: {
    icon: [
      { url: '/assets/brand/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/assets/brand/mark.svg', type: 'image/svg+xml' },
    ],
    apple: { url: '/assets/brand/apple-touch-icon-180.png', sizes: '180x180' },
  },
}

export const viewport: Viewport = { themeColor: '#060C1C' }

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  return (
    // The inline script adds the "js" class before hydration, hence suppressHydrationWarning.
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} className={locale === 'tr' ? montserrat.variable : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        {/* Only the headline font of the page's script is preloaded (design.md §14). */}
        {locale !== 'tr' && (
          <link
            rel="preload"
            href={`/assets/fonts/${locale === 'ar' ? 'ko-sans-arabic' : 'loew-latin'}-700.woff2`}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body>{children}</body>
    </html>
  )
}
