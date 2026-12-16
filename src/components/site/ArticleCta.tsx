import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionary'
import { resolveButtons, type CtaButton, type CtaFields } from '@/lib/articles'
import { CtaLink } from './CtaLink'

type Props = {
  data: Partial<CtaFields> | null | undefined
  locale: string
  dict: Dictionary['articles']
  /** The digits of the WhatsApp number in Site Settings, if there is one. */
  whatsapp?: string
  articleTitle: string
}

function ButtonLink({ button, className }: { button: CtaButton; className: string }) {
  const { target, label } = button
  if (target.kind === 'contact') {
    return (
      <CtaLink href="#contact" topic="help" className={className}>
        {label}
      </CtaLink>
    )
  }
  return target.external ? (
    <a className={className} href={target.href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <Link className={className} href={target.href}>
      {label}
    </Link>
  )
}

/** The buttons of a call to action: lime + ghost on dark/blue, primary + blue outline on light. */
export function CtaButtons({ data, locale, dict, whatsapp, articleTitle, variant = 'dark' }: Props & { variant?: 'dark' | 'light' }) {
  const opts = { locale, whatsapp, message: dict.whatsappMessage.replace('{title}', articleTitle) }
  const { primary, secondary } = resolveButtons(data, opts, { help: dict.ctaPrimary, whatsapp: dict.ctaWhatsapp })
  const primaryClass = variant === 'light' ? 'btn btn-primary' : 'btn btn-lime'
  const secondaryClass = variant === 'light' ? 'btn btn-outline' : 'btn btn-ghost'
  return (
    <div className="btn-row">
      <ButtonLink button={primary} className={primaryClass} />
      {secondary && <ButtonLink button={secondary} className={secondaryClass} />}
    </div>
  )
}

/** The "we can help" box in the middle of an article. */
export function InlineCta(props: Props) {
  const { data, dict } = props
  return (
    <aside className="art-cta reveal" aria-label={data?.heading?.trim() || dict.ctaHeading}>
      <h2 className="art-cta-title">{data?.heading?.trim() || dict.ctaHeading}</h2>
      <p>{data?.text?.trim() || dict.ctaText}</p>
      <CtaButtons {...props} variant="light" />
    </aside>
  )
}
