import type { Locale } from '../../i18n/locales'
import { ar } from './ar'
import { en } from './en'
import { tr } from './tr'

export interface LegalDoc {
  title: string
  subtitle: string
  metaDescription: string
  /** Short Markdown. A link like "/privacy" gets the locale prefix when the page is shown. */
  body: string
}

export interface LegalContent {
  eyebrow: string
  updatedLabel: string
  privacy: LegalDoc
  terms: LegalDoc
}

/** The date of the texts below. Change it with every change of their meaning. */
export const LEGAL_UPDATED = '2026-12-26'

export const LEGAL_CONTENT: Record<Locale, LegalContent> = { ar, en, tr }
