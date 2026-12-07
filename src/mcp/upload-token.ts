import { createHmac, timingSafeEqual } from 'node:crypto'

export const UPLOAD_LINK_MINUTES = 15

export interface UploadGrant {
  /** Id of the MCP key that asked for the link; it is checked again when the file arrives. */
  key: string
  filename: string
  alt: { ar?: string; en?: string; tr?: string }
  /** Set when the file replaces the one of an existing media document. */
  id?: string
  expires: number
}

const sign = (body: string, secret: string): Buffer => createHmac('sha256', secret).update(`mcp-upload:${body}`).digest()

export function createUploadToken(grant: Omit<UploadGrant, 'expires'>, secret: string, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ ...grant, expires: now + UPLOAD_LINK_MINUTES * 60_000 })).toString('base64url')
  return `${body}.${sign(body, secret).toString('base64url')}`
}

export function readUploadToken(token: string, secret: string, now = Date.now()): UploadGrant | undefined {
  const [body, signature] = token.split('.')
  if (!body || !signature) return undefined
  const given = Buffer.from(signature, 'base64url')
  const expected = sign(body, secret)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined
  const grant = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as UploadGrant
  return grant.expires > now ? grant : undefined
}
