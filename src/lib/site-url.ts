/** The public address of the site: canonical, hreflang and share links are built from it. */
const PUBLIC_URL = 'https://mcreative.agency'

const LOOPBACK = /^(localhost|.+\.localhost|127\..+|0\.0\.0\.0|\[::1?\])$/

/**
 * NEXT_PUBLIC_SERVER_URL overrides the address, for a trial domain for example. A missing, invalid or
 * localhost value is ignored, because search engines and share previews cannot open it.
 */
export function resolveSiteUrl(configured: string | undefined): URL {
  const value = configured?.trim()
  if (!value || !URL.canParse(value)) return new URL(PUBLIC_URL)
  const url = new URL(value)
  return /^https?:$/.test(url.protocol) && !LOOPBACK.test(url.hostname) ? url : new URL(PUBLIC_URL)
}

export function siteUrl(): URL {
  // Read through an alias: Next.js would replace `process.env.NEXT_PUBLIC_…` with the build machine's value.
  const env = process.env
  return resolveSiteUrl(env.NEXT_PUBLIC_SERVER_URL)
}
