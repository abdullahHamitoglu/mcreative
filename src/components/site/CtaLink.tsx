'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import type { Topic } from '@/lib/inquiry'

export const TOPIC_EVENT = 'mc:topic'

/** A link to the contact form that also selects the matching topic there (design.md §13). */
export function CtaLink({
  href,
  topic,
  className,
  onClick,
  children,
}: {
  href: string
  topic: Topic
  className: string
  onClick?: () => void
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        onClick?.()
        window.dispatchEvent(new CustomEvent<Topic>(TOPIC_EVENT, { detail: topic }))
      }}
    >
      {children}
    </Link>
  )
}
