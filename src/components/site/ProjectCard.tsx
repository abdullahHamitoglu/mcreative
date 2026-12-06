import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import type { ProjectCardData } from '@/lib/projects'
import { splitTitle } from '@/lib/text'

const POSITION_CLASS = { center: undefined, left: 'pos-start', right: 'pos-end' } as const

export function ProjectTitle({ title }: { title: string }) {
  const { main, sub } = splitTitle(title)
  return (
    <>
      {main}
      {sub && (
        <>
          {' '}
          <span className="t-sub">{sub}</span>
        </>
      )}
    </>
  )
}

export function ProjectCard({
  project,
  index,
  locale,
  dict,
  hidden,
}: {
  project: ProjectCardData
  index: number
  locale: Locale
  dict: Pick<Dictionary['projects'], 'design' | 'development'>
  hidden?: boolean
}) {
  const { cover, discipline } = project
  return (
    <article className="proj-card reveal" style={{ '--i': index % 3 } as CSSProperties} hidden={hidden}>
      <Link className="proj-link" href={`/${locale}/projects/${project.slug}`}>
        {cover ? (
          <div className="proj-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={POSITION_CLASS[project.coverPosition]}
              src={cover.url}
              width={cover.width}
              height={cover.height}
              alt={cover.alt}
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : (
          <div className="proj-media empty" aria-hidden="true" />
        )}
        <div className="proj-body">
          <div className="proj-meta">
            <span className={`badge${discipline === 'development' ? ' badge--dev' : ''}`}>{dict[discipline]}</span>
            {project.category && <span className="proj-cat">{project.category}</span>}
          </div>
          <h3>
            <ProjectTitle title={project.title} />
          </h3>
          <p>{project.summary}</p>
        </div>
      </Link>
    </article>
  )
}
