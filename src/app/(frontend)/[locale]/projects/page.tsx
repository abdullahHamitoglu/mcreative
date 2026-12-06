import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { PageShell } from '@/components/site/PageShell'
import { ProjectsBrowser } from '@/components/site/ProjectsBrowser'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'
import { featuredFirst, toCard } from '@/lib/projects'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const dict = getDictionary(locale).projects
  return pageMetadata({ locale, path: '/projects', title: dict.nav, description: dict.metaDescription })
}

export default async function ProjectsPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'projects', pagination: false, locale })

  return (
    <PageShell locale={locale} path="/projects">
      <ProjectsBrowser projects={featuredFirst(docs).map(toCard)} locale={locale} dict={getDictionary(locale).projects} />
    </PageShell>
  )
}
