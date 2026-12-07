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

/** The buttons of a call to action: the first is lime, the second a ghost button on the blue. */
export function CtaButtons({ data, locale, dict, whatsapp, articleTitle }: Props) {
  const opts = { locale, whatsapp, message: dict.whatsappMessage.replace('{title}', articleTitle) }
  const { primary, secondary } = resolveButtons(data, opts, { help: dict.ctaPrimary, whatsapp: dict.ctaWhatsapp })
  return (
    <div className="btn-row">
      <ButtonLink button={primary} className="btn btn-lime" />
      {secondary && <ButtonLink button={secondary} className="btn btn-ghost" />}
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
      <CtaButtons {...props} />
    </aside>
  )
}
