import { hasKashida, plain, shortKashida, splitHighlight } from '@/lib/text'

/** Kashida is visual only: assistive tech reads the plain word, and mobile gets a shorter stretch. */
export function Stretched({ text, className }: { text: string; className?: string }) {
  if (!hasKashida(text)) return <span className={className}>{text}</span>
  return (
    <>
      <span className="sr-only">{plain(text)}</span>
      <span aria-hidden="true" className={className}>
        <span className="k-d">{text}</span>
        <span className="k-m">{shortKashida(text)}</span>
      </span>
    </>
  )
}

export function Heading({
  as: Tag = 'h2',
  title,
  highlight,
  highlightClass,
  className,
  id,
}: {
  as?: 'h1' | 'h2'
  title: string
  highlight: string
  highlightClass: string
  className?: string
  id?: string
}) {
  const { before, match, after } = splitHighlight(title, highlight)
  return (
    <Tag id={id} className={className}>
      {before}
      {match && <Stretched text={match} className={highlightClass} />}
      {after}
    </Tag>
  )
}
