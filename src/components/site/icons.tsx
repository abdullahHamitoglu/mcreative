/** Line icons of the design (1.75px stroke, design.md §6). Sized by CSS or by the parent box. */
import type { ReactNode } from 'react'

function Icon({ children, strokeWidth = 1.75, size }: { children: ReactNode; strokeWidth?: number; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const MenuIcon = () => (
  <Icon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
)
export const CloseIcon = () => (
  <Icon>
    <path d="M18 6L6 18M6 6l12 12" />
  </Icon>
)
export const ChevronDownIcon = () => (
  <Icon strokeWidth={2} size={14}>
    <path d="M6 9l6 6 6-6" />
  </Icon>
)
export const CheckIcon = () => (
  <Icon strokeWidth={2.5}>
    <path d="M20 6L9 17l-5-5" />
  </Icon>
)
export const InstagramIcon = () => (
  <Icon>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5h.01" />
  </Icon>
)
export const LinkedinIcon = () => (
  <Icon>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 11v5M8 8v.01M12 16v-5M12 13a2 2 0 0 1 4 0v3" />
  </Icon>
)
export const WhatsappIcon = () => (
  <Icon>
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21Z" />
    <path d="M9.2 8.8c.2-.3.6-.4.9-.1l1.1 1.1c.2.2.3.6.1.9l-.6.7a4.6 4.6 0 0 0 2.9 2.9l.7-.6c.3-.2.7-.1.9.1l1.1 1.1c.3.3.2.7-.1.9-.7.5-1.7.7-2.8.2a8.2 8.2 0 0 1-4.4-4.4c-.5-1.1-.3-2.1.2-2.8Z" />
  </Icon>
)

export const SOCIAL_ICONS = {
  instagram: <InstagramIcon />,
  linkedin: <LinkedinIcon />,
  whatsapp: <WhatsappIcon />,
} as const

export const SOCIAL_LABELS = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
} as const

export const CARD_ICONS = {
  layers: (
    <Icon>
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
    </Icon>
  ),
  bolt: (
    <Icon>
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </Icon>
  ),
  people: (
    <Icon>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Icon>
  ),
} as const

export const SERVICE_ICONS = {
  strategy: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 12h.01" />
    </Icon>
  ),
  identity: CARD_ICONS.layers,
  visual: (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M4 18l5-5 4 4 3-3 5 5" />
    </Icon>
  ),
  marketing: (
    <Icon>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </Icon>
  ),
} as const
