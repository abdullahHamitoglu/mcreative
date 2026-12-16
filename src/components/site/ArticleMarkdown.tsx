import type { ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Article text is short Markdown. No raw HTML (react-markdown shows it as plain text and has no HTML
 * plugin here), no images (they come from the image block, from our own library) and unsafe link schemes
 * are dropped by react-markdown's default URL check.
 */
export function ArticleMarkdown({ children, locale, ids = [] }: { children: string; locale: string; ids?: string[] }) {
  // "#" and "##" are both h2: the page already has its one h1. `ids` are used in order, one per h2.
  let next = 0
  const h2 = ({ children: content }: { children?: ReactNode }) => <h2 id={ids[next++]}>{content}</h2>

  const components: Components = {
    h1: h2,
    h2,
    h3: ({ children: content }) => <h3>{content}</h3>,
    h4: ({ children: content }) => <h4>{content}</h4>,
    h5: ({ children: content }) => <h4>{content}</h4>,
    h6: ({ children: content }) => <h4>{content}</h4>,
    a: ({ href, children: content }) => {
      const external = /^https?:\/\//i.test(href ?? '')
      const target = href?.startsWith('/') && !href.startsWith('//') ? `/${locale}${href === '/' ? '' : href}` : href
      return external ? (
        <a href={target} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      ) : (
        <a href={target}>{content}</a>
      )
    },
    table: ({ children: content }) => (
      <div className="art-table">
        <table>{content}</table>
      </div>
    ),
  }

  return (
    <Markdown remarkPlugins={[remarkGfm]} components={components} disallowedElements={['img']} unwrapDisallowed>
      {children}
    </Markdown>
  )
}
