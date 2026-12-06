import { notFound } from 'next/navigation'

/** Unknown paths get the site's own 404 page instead of the unstyled Next.js one. */
export default function UnknownPage() {
  notFound()
}
