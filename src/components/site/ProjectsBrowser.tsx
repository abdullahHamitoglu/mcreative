'use client'

import { useEffect, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import type { Discipline, ProjectCardData } from '@/lib/projects'
import { ProjectCard } from './ProjectCard'

type Filter = 'all' | Discipline
const isDiscipline = (value: string): value is Discipline => value === 'design' || value === 'development'

/** The projects page: dark title band with the filter, then the grid. The filter is kept in the URL hash. */
export function ProjectsBrowser({ projects, locale, dict }: { projects: ProjectCardData[]; locale: Locale; dict: Dictionary['projects'] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [announce, setAnnounce] = useState(false)

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    // The hash exists only in the browser: reading it during render would not match the server's HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isDiscipline(hash)) setFilter(hash)
  }, [])

  const count = (key: Filter) => (key === 'all' ? projects.length : projects.filter((p) => p.discipline === key).length)
  const chips = (['all', 'design', 'development'] as const).filter((key) => key === 'all' || count(key) > 0)

  const choose = (key: Filter) => {
    setFilter(key)
    setAnnounce(true)
    const { pathname, search } = window.location
    window.history.replaceState(window.history.state, '', `${pathname}${search}${key === 'all' ? '' : `#${key}`}`)
  }

  return (
    <>
      <section className="sec dark page-head">
        <div className="container">
          <div className="copy tight">
            <span className="eyebrow">{dict.eyebrow}</span>
            <h1 className="on-dark page-title">{dict.title}</h1>
            <p className="sub">{dict.subtitle}</p>
            <div className="filter" role="group" aria-label={dict.filterLabel}>
              {chips.map((key) => (
                <button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => choose(key)}>
                  {dict[key]} <span className="chip-n num">{count(key)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="sec light">
        <div className="container stack">
          <p className="sr-only" role="status" aria-live="polite">
            {announce && dict.filterStatus.replace('{count}', String(count(filter)))}
          </p>
          {projects.length > 0 ? (
            <div className="proj-grid" id="proj-grid">
              {projects.map((p, i) => (
                <ProjectCard
                  key={p.slug}
                  project={p}
                  index={i}
                  locale={locale}
                  dict={dict}
                  hidden={filter !== 'all' && p.discipline !== filter}
                />
              ))}
            </div>
          ) : (
            <p className="p">{dict.empty}</p>
          )}
        </div>
      </section>
    </>
  )
}
