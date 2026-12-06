import type { Locale } from './locales'
import { ar } from './dictionaries/ar'
import { en } from './dictionaries/en'
import { tr } from './dictionaries/tr'

/** Interface strings. Page copy lives in Payload, see `src/content`. */
export interface Dictionary {
  shell: {
    skipToContent: string
    logoHomeLabel: string
    mainNav: string
    mobileNav: string
    mobileMenu: string
    openMenu: string
    closeMenu: string
    language: string
    cta: string
    ctaShort: string
  }
  form: {
    name: string
    namePlaceholder: string
    contact: string
    contactPlaceholder: string
    topic: string
    topicIdea: string
    topicAi: string
    /** Contains the literal token "{price}". */
    topicVibe: string
    brief: string
    briefPlaceholder: string
    submit: string
    sending: string
    errorName: string
    errorContact: string
    success: string
    failure: string
    tooMany: string
  }
  projects: {
    nav: string
    eyebrow: string
    title: string
    subtitle: string
    metaDescription: string
    filterLabel: string
    all: string
    design: string
    development: string
    /** Contains the literal token "{count}". */
    filterStatus: string
    empty: string
    backToAll: string
    client: string
    period: string
    technologies: string
    gallery: string
    sourceUrl: string
    liveUrl: string
  }
  services: { eyebrow: string; title: string; description: string }
  offers: { eyebrow: string; title: string; description: string }
  markets: { eyebrow: string; title: string; description: string }
  about: { eyebrow: string; process: string; foundersEyebrow: string; foundersTitle: string }
  notFound: { title: string; description: string; backHome: string }
}

const dictionaries: Record<Locale, Dictionary> = { ar, en, tr }

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.ar
}
