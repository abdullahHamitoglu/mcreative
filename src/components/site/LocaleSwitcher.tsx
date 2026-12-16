'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { LOCALES, LOCALE_LABELS, type Locale } from '@/i18n/locales'
import { ChevronDownIcon } from './icons'

/** Swaps the leading /{locale} segment of the current path, keeping the rest of the URL. */
function pathForLocale(pathname: string, locale: Locale): string {
  const [, , ...rest] = pathname.split('/')
  return `/${[locale, ...rest].join('/')}`
}

export function LocaleSwitcher({ locale, label, available = LOCALES }: { locale: Locale; label: string; available?: readonly Locale[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeydown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeydown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="lang">
      <button
        ref={buttonRef}
        type="button"
        className="lang-btn"
        aria-label={`${label}: ${LOCALE_LABELS[locale]}`}
        aria-expanded={open}
        aria-controls="lang-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">{locale.toUpperCase()}</span>
        <ChevronDownIcon />
      </button>
      <ul id="lang-menu" className="lang-menu" hidden={!open}>
        {LOCALES.filter((l) => l !== locale && available.includes(l)).map((l) => (
          <li key={l}>
            {/* A full page load on purpose: <html lang/dir> and the fonts change with the locale. */}
            <a href={pathForLocale(pathname, l)} lang={l} hrefLang={l}>
              {LOCALE_LABELS[l]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
