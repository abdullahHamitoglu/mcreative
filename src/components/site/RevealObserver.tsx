'use client'

import { useEffect } from 'react'

/**
 * Fades in every `.reveal` element of the page once, when it scrolls into view. One observer for the
 * whole page keeps the sections themselves server components. CSS hides `.reveal` only when scripts
 * run and motion is allowed, so nothing is lost without it.
 */
export function RevealObserver() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.classList.add('in')
          observer.unobserve(e.target)
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    document.querySelectorAll('.reveal:not(.in)').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return null
}
