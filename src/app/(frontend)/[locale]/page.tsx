import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Ai, Contact, Hero, How, Partner, Vibe, Work } from '@/components/site/HomeSections'
import { PageShell } from '@/components/site/PageShell'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'
import { mixed, toCard } from '@/lib/projects'
import { getHomeData } from '@/lib/site-data'
import { plain } from '@/lib/text'

export const dynamic = 'force-dynamic'

const FEATURED_MAX = 6

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const { seo } = await getHomeData(locale)
  return pageMetadata({ locale, path: '', title: plain(seo.title), description: plain(seo.description) })
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dict = getDictionary(locale)

  const payload = await getPayload({ config })
  const [home, featured] = await Promise.all([
    getHomeData(locale),
    payload.find({ collection: 'projects', where: { featured: { equals: true } }, limit: 100, locale }),
  ])
  const projects = mixed(featured.docs).map(toCard).filter((p) => p.cover).slice(0, FEATURED_MAX)

  return (
    <PageShell locale={locale} path="">
      <Hero data={home.hero} image={home.images.hero} />
      <Partner data={home.partner} />
      <Ai data={home.ai} image={home.images.ai} />
      <Vibe data={home.vibe} image={home.images.vibe} />
      <Work data={home.work} projects={projects} locale={locale} dict={dict.projects} />
      <How data={home.how} />
      <Contact data={home.contact} price={home.vibe.price} locale={locale} dict={dict.form} />
    </PageShell>
  )
}
