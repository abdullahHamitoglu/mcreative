'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import type { NavLink } from '@/lib/nav'
import type { SiteData } from '@/lib/site-data'
import { isLatinOnly } from '@/lib/text'
import { CtaLink } from './CtaLink'
import { CloseIcon, MenuIcon, SOCIAL_ICONS, SOCIAL_LABELS } from './icons'
import { LocaleSwitcher } from './LocaleSwitcher'

function Logo() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="brand-logo" src="/assets/brand/logo-on-dark.svg" width={124} height={24} alt="M Creative" />
}

function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return scrolled
}

/** The id of the home-page section currently in the middle of the screen. */
function useActiveSection(nav: NavLink[]): string | undefined {
  const [active, setActive] = useState<string>()
  const ids = nav.flatMap((l) => l.section ?? []).join(' ')
  useEffect(() => {
    if (!ids) return
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-35% 0px -55% 0px' },
    )
    ids.split(' ').forEach((id) => {
      const section = document.getElementById(id)
      if (section) spy.observe(section)
    })
    return () => spy.disconnect()
  }, [ids])
  return active
}

export function Header({
  nav,
  socials = [],
  locale,
  isHome,
  dict,
  availableLocales,
}: {
  nav: NavLink[]
  socials?: SiteData['socials']
  locale: Locale
  isHome: boolean
  dict: Dictionary['shell']
  availableLocales?: readonly Locale[]
}) {
  const scrolled = useScrolled()
  const active = useActiveSection(nav)
  const [open, setOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) openRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close(true)
      if (e.key !== 'Tab') return
      const items = drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button')
      if (!items?.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    const desktop = window.matchMedia('(min-width:1200px)')
    const onDesktop = () => desktop.matches && close(false)

    document.addEventListener('keydown', onKeydown)
    desktop.addEventListener('change', onDesktop)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeydown)
      desktop.removeEventListener('change', onDesktop)
    }
  }, [open, close])

  const latin = (label: string) => (locale === 'ar' && isLatinOnly(label) ? 'latin' : '')
  const contactHref = isHome ? '#contact' : `/${locale}#contact`

  return (
    <>
      <header id="site-header" className={`site-header${scrolled ? ' scrolled' : ''}`}>
        <div className="container header-in">
          <Link href={isHome ? '#hero' : `/${locale}`} className="logo-link" aria-label={dict.logoHomeLabel}>
            <Logo />
          </Link>
          <nav className="nav" aria-label={dict.mainNav}>
            {nav.map((l) => {
              const isActive = l.current || (l.section !== undefined && l.section === active)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`${latin(l.label)}${isActive ? ' active' : ''}`.trim() || undefined}
                  aria-current={l.current ? 'page' : isActive ? 'true' : undefined}
                >
                  {l.label}
                </Link>
              )
            })}
          </nav>
          <div className="header-actions">
            <LocaleSwitcher locale={locale} label={dict.language} available={availableLocales} />
            {socials.map(({ key, href }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="icon-btn social-btn"
                aria-label={SOCIAL_LABELS[key]}
                title={SOCIAL_LABELS[key]}
              >
                {SOCIAL_ICONS[key]}
              </a>
            ))}
            <CtaLink href={contactHref} topic="idea" className="btn btn-primary btn-sm">
              {dict.cta}
            </CtaLink>
            <button
              ref={openRef}
              type="button"
              className="icon-btn menu-open"
              aria-label={dict.openMenu}
              aria-expanded={open}
              aria-controls="mobile-drawer"
              onClick={() => setOpen(true)}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      <div
        ref={drawerRef}
        id="mobile-drawer"
        className={`drawer${open ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={dict.mobileMenu}
        hidden={!open}
      >
        <div className="drawer-top">
          <Logo />
          <button ref={closeRef} type="button" className="icon-btn" aria-label={dict.closeMenu} onClick={() => close(true)}>
            <CloseIcon />
          </button>
        </div>
        <nav aria-label={dict.mobileNav}>
          {nav.map((l) => (
            <Link key={l.href} href={l.href} className={latin(l.label) || undefined} onClick={() => close(false)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="drawer-foot">
          {socials.length > 0 && (
            <div className="drawer-socials">
              {socials.map(({ key, href }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="icon-btn social-btn"
                  aria-label={SOCIAL_LABELS[key]}
                  title={SOCIAL_LABELS[key]}
                  onClick={() => close(false)}
                >
                  {SOCIAL_ICONS[key]}
                </a>
              ))}
            </div>
          )}
          <CtaLink href={contactHref} topic="idea" className="btn btn-primary btn-block" onClick={() => close(false)}>
            {dict.ctaShort}
          </CtaLink>
        </div>
      </div>
    </>
  )
}
