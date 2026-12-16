'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import { ALL_CATEGORY, categoryFilters, matchesCategory, resolveCategoryHash, type ProjectCardData } from '@/lib/projects'
import { ProjectCard } from './ProjectCard'

/** The projects page: dark title band with the category filter, then the grid. The filter is kept in the URL hash. */
export function ProjectsBrowser({ projects, locale, dict }: { projects: ProjectCardData[]; locale: Locale; dict: Dictionary['projects'] }) {
  const categories = useMemo(() => categoryFilters(projects), [projects])
  const [filter, setFilter] = useState<string>(ALL_CATEGORY)
  const [announce, setAnnounce] = useState(false)

  useEffect(() => {
    const resolved = resolveCategoryHash(window.location.hash, categories)
    // The hash exists only in the browser: reading it during render would not match the server's HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFilter(resolved)
  }, [categories])

  const chips = [
    { key: ALL_CATEGORY, label: dict.all, count: projects.length },
    ...categories.map(({ key, count }) => ({ key, label: key, count })),
  ]
  const activeCount = chips.find((chip) => chip.key === filter)?.count ?? projects.length

  const choose = (key: string) => {
    setFilter(key)
    setAnnounce(true)
    const { pathname, search } = window.location
    window.history.replaceState(window.history.state, '', `${pathname}${search}${key === ALL_CATEGORY ? '' : `#${encodeURIComponent(key)}`}`)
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
              {chips.map(({ key, label, count }) => (
                <button
                  key={key === ALL_CATEGORY ? 'all' : `cat:${key}`}
                  type="button"
                  className="chip"
                  aria-pressed={filter === key}
                  onClick={() => choose(key)}
                >
                  {label} <span className="chip-n num">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="sec light">
        <div className="container stack">
          <p className="sr-only" role="status" aria-live="polite">
            {announce && dict.filterStatus.replace('{count}', String(activeCount))}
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
                  hidden={!matchesCategory(p, filter)}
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
