import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { PageShell } from '@/components/site/PageShell'
import { ProjectTitle } from '@/components/site/ProjectCard'
import { getDictionary } from '@/i18n/dictionary'
import { isLocale, isRtl, type Locale } from '@/i18n/locales'
import { pageMetadata } from '@/lib/metadata'
import { mediaImage, type ImageData } from '@/lib/payload-helpers'
import { galleryRows, toDetail, type GalleryShot } from '@/lib/projects'
import { metaDescription } from '@/lib/text'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string; slug: string }> }

const getProject = cache(async (slug: string, locale: Locale) => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'projects', where: { slug: { equals: slug } }, limit: 1, locale })
  return docs[0] ?? null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const project = await getProject(slug, locale)
  if (!project) return { title: getDictionary(locale).notFound.title }
  return pageMetadata({
    locale,
    path: `/projects/${project.slug}`,
    title: project.title,
    description: metaDescription(project.summary),
    image: mediaImage(project.ogImage) ?? mediaImage(project.coverImage, 'full'),
    type: 'article',
  })
}

function Shot({ image, className = '', lazy = true }: { image: ImageData & Pick<GalleryShot, 'caption'>; className?: string; lazy?: boolean }) {
  return (
    <figure className={`shot ${className} reveal`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} width={image.width} height={image.height} alt={image.alt} loading={lazy ? 'lazy' : undefined} decoding="async" />
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>
  )
}

export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const doc = await getProject(slug, locale)
  if (!doc) notFound()

  const project = toDetail(doc)
  const dict = getDictionary(locale).projects
  const facts = [
    ...(project.client ? [{ label: dict.client, value: project.client }] : []),
    ...(project.period ? [{ label: dict.period, value: project.period }] : []),
    ...project.team.map(({ name, role }) => ({ label: role, value: name })),
  ]
  const sourceLink = project.sourceUrl && (
    <a className="btn btn-primary" href={project.sourceUrl} target="_blank" rel="noopener noreferrer">
      {dict.sourceUrl}
    </a>
  )

  return (
    <PageShell locale={locale} path={`/projects/${project.slug}`}>
      <section className="sec dark page-head">
        <div className="container">
          <div className="copy tight">
            <Link className="crumb" href={`/${locale}/projects`}>
              <span aria-hidden="true">{isRtl(locale) ? '→' : '←'}</span> {dict.backToAll}
            </Link>
            <div className="proj-meta on-dark-meta">
              <span className="badge badge-dark">{dict[project.discipline]}</span>
              {project.category && <span className="proj-cat">{project.category}</span>}
            </div>
            <h1 className="on-dark page-title">
              <ProjectTitle title={project.title} />
            </h1>
            <p className="sub lead">{project.summary}</p>
            {facts.length > 0 && (
              <dl className="facts">
                {facts.map(({ label, value }, i) => (
                  <div key={i}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {project.tags.length > 0 && (
              <>
                <h2 className="sr-only">{dict.technologies}</h2>
                <ul className="tags">
                  {project.tags.map((tag) => (
                    <li key={tag} className="tag latin">
                      {tag}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {(sourceLink || project.liveUrl) && (
              <div className="btn-row">
                {sourceLink}
                {project.liveUrl && (
                  <a className="btn btn-ghost" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                    {dict.liveUrl}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="sec light">
        <div className="container stack">
          {project.heroShot && <Shot image={project.heroShot} className="cover-shot" lazy={false} />}
          {project.body.length > 0 && (
            <div className="prose reveal">
              {project.body.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </div>
          )}
          {project.gallery.length > 0 && (
            <>
              <h2 className="sr-only">{dict.gallery}</h2>
              <div className="gallery">
                {galleryRows(project.gallery, project.discipline).map(({ phone, shots }, row) =>
                  phone ? (
                    <div key={row} className="shot-row">
                      {shots.map((shot, i) => (
                        <Shot key={i} image={shot} className="shot--phone" />
                      ))}
                    </div>
                  ) : (
                    <Shot key={row} image={shots[0]} />
                  ),
                )}
              </div>
            </>
          )}
          <div className="btn-row">
            {sourceLink}
            <Link className="btn btn-dark" href={`/${locale}/projects`}>
              {dict.backToAll}
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  )
}
