import type { Dictionary } from '@/i18n/dictionary'
import type { PreparedBlock } from '@/lib/articles'
import { mediaImage, type ImageData } from '@/lib/payload-helpers'
import { ArticleMarkdown } from './ArticleMarkdown'
import { InlineCta } from './ArticleCta'

interface Shared {
  locale: string
  dict: Dictionary['articles']
  whatsapp?: string
  articleTitle: string
}

function Figure({ image, caption, className }: { image: ImageData; caption?: string | null; className?: string }) {
  return (
    <figure className={`art-figure${className ? ` ${className}` : ''} reveal`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} width={image.width} height={image.height} alt={image.alt} loading="lazy" decoding="async" />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

const TONE_ICON = {
  tip: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />,
  warning: <path d="M12 4 2.5 20h19L12 4Zm0 6v5m0 3v.01" />,
  note: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-11v6m0-9v.01" />,
} as const

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export function ArticleBlocks({ blocks, ...shared }: { blocks: PreparedBlock[] } & Shared) {
  const { locale, dict } = shared
  return (
    <div className="art-body">
      {blocks.map(({ block, ids }, index) => {
        const key = block.id ?? index
        switch (block.blockType) {
          case 'text':
            return (
              <div key={key} className="art-text">
                <ArticleMarkdown locale={locale} ids={ids}>
                  {block.body}
                </ArticleMarkdown>
              </div>
            )
          case 'steps':
            return (
              <section key={key} className="art-text">
                {block.heading?.trim() && <h2 id={ids[0]}>{block.heading}</h2>}
                <ol className="art-steps">
                  {(block.items ?? []).map((item, i) => {
                    const image = mediaImage(item.image, 'full')
                    return (
                      <li key={item.id ?? i} className="art-step">
                        <h3>{item.title}</h3>
                        {item.body?.trim() && <ArticleMarkdown locale={locale}>{item.body}</ArticleMarkdown>}
                        {image && <Figure image={image} />}
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          case 'callout': {
            const tone = block.tone ?? 'tip'
            return (
              <aside key={key} className={`art-callout art-callout--${tone}`}>
                <span className="art-callout-icon">
                  <Icon>{TONE_ICON[tone]}</Icon>
                </span>
                <div className="art-callout-body">
                  <strong className="art-callout-title">{block.title?.trim() || dict.tips[tone]}</strong>
                  <ArticleMarkdown locale={locale}>{block.body}</ArticleMarkdown>
                </div>
              </aside>
            )
          }
          case 'compare': {
            const sides = [
              { kind: 'wrong', title: block.wrongTitle?.trim() || dict.wrong, body: block.wrong, image: mediaImage(block.wrongImage, 'card'), mark: <path d="m6 6 12 12M18 6 6 18" /> },
              { kind: 'right', title: block.rightTitle?.trim() || dict.right, body: block.right, image: mediaImage(block.rightImage, 'card'), mark: <path d="m5 12.5 4.5 4.5L19 7.5" /> },
            ] as const
            return (
              <div key={key} className="art-compare">
                {sides.map((side) => (
                  <section key={side.kind} className={`art-cmp art-cmp--${side.kind}`}>
                    <h3>
                      <span className="art-cmp-mark">
                        <Icon>{side.mark}</Icon>
                      </span>
                      {side.title}
                    </h3>
                    <ArticleMarkdown locale={locale}>{side.body}</ArticleMarkdown>
                    {side.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={side.image.url} width={side.image.width} height={side.image.height} alt={side.image.alt} loading="lazy" decoding="async" />
                    )}
                  </section>
                ))}
              </div>
            )
          }
          case 'image': {
            const image = mediaImage(block.image, 'full')
            return image ? <Figure key={key} image={image} caption={block.caption} className="art-figure--wide" /> : null
          }
          case 'cta':
            return <InlineCta key={key} data={block} {...shared} />
          default:
            return null
        }
      })}
    </div>
  )
}
