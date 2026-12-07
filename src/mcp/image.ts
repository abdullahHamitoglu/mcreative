import dns from 'node:dns'
import type { IncomingMessage } from 'node:http'
import https from 'node:https'
import net, { type LookupFunction } from 'node:net'
import path from 'node:path'
import sharp from 'sharp'

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024
const TOO_LARGE = `The image is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`
const DOWNLOAD_TIMEOUT_MS = 20_000
const MAX_REDIRECTS = 3

/** Image formats the website shows. SVG is left out on purpose: it can carry scripts. */
const FORMATS: Record<string, { ext: string; mimetype: string }> = {
  jpeg: { ext: '.jpg', mimetype: 'image/jpeg' },
  png: { ext: '.png', mimetype: 'image/png' },
  webp: { ext: '.webp', mimetype: 'image/webp' },
  gif: { ext: '.gif', mimetype: 'image/gif' },
  avif: { ext: '.avif', mimetype: 'image/avif' },
}

export interface ImageFile {
  name: string
  data: Buffer
  size: number
  mimetype: string
}

/** A mistake the caller can fix; its message is safe to show. Other errors are logged, not shown. */
export class ImageError extends Error {}

const blocked = new net.BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
] as const) {
  blocked.addSubnet(address, prefix, 'ipv4')
}
blocked.addSubnet('2001::', 23, 'ipv6') // Teredo and other special ranges
blocked.addSubnet('2001:db8::', 32, 'ipv6')
blocked.addSubnet('2002::', 16, 'ipv6') // 6to4, can wrap a private IPv4 address
const globalV6 = new net.BlockList()
globalV6.addSubnet('2000::', 3, 'ipv6')

/** False for the server itself, its private network and cloud metadata addresses. */
export function isPublicAddress(address: string): boolean {
  if (net.isIPv4(address)) return !blocked.check(address, 'ipv4')
  return net.isIPv6(address) && globalV6.check(address, 'ipv6') && !blocked.check(address, 'ipv6')
}

/** Checks the very addresses the connection uses, so a DNS answer cannot change after the check. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(new ImageError(`The host "${hostname}" was not found.`), '', 0)
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new ImageError('This address is not a public website.'), '', 0)
    }
    if (options.all) return callback(null, addresses)
    callback(null, addresses[0].address, addresses[0].family)
  })
}

export async function readLimited(chunks: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const parts: Uint8Array[] = []
  let total = 0
  for await (const chunk of chunks) {
    total += chunk.length
    if (total > MAX_IMAGE_BYTES) throw new ImageError(TOO_LARGE)
    parts.push(chunk)
  }
  return Buffer.concat(parts)
}

export function parseImageUrl(value: string, base?: URL): URL {
  if (!URL.canParse(value, base)) throw new ImageError('The url is not valid.')
  const url = new URL(value, base)
  if (url.protocol !== 'https:') throw new ImageError('Only https:// image links are accepted.')
  // A literal IP address never goes through the DNS lookup above.
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host) && !isPublicAddress(host)) throw new ImageError('This address is not a public website.')
  return url
}

function request(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const headers = { Accept: 'image/*', 'User-Agent': 'Mozilla/5.0 (compatible; image-import)' }
    https.get(url, { lookup: publicLookup, signal, headers }, resolve).on('error', reject)
  })
}

async function download(link: string): Promise<{ data: Buffer; name: string }> {
  const signal = AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)
  let url = parseImageUrl(link)
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await request(url, signal)
      const status = res.statusCode ?? 0
      if (status >= 300 && status < 400 && res.headers.location) {
        res.destroy()
        url = parseImageUrl(res.headers.location, url)
        continue
      }
      if (status !== 200) {
        res.destroy()
        throw new ImageError(`The link answered with status ${status}.`)
      }
      return { data: await readLimited(res), name: path.posix.basename(url.pathname) }
    }
  } catch (err) {
    if (err instanceof ImageError) throw err
    throw new ImageError(signal.aborted ? 'The download took too long.' : 'The image could not be downloaded from this link.')
  }
  throw new ImageError('The link redirects too many times.')
}

/** Plain ASCII names keep the public links readable: "My Photo (1).JPG" -> "my-photo-1.jpg". */
export function fileName(name: string, ext: string): string {
  const base = name
    .replace(/^.*[\\/]/, '')
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/%[0-9a-f]{2}/gi, '-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '')
  return `${base || 'image'}${ext}`
}

/** The type comes from the content, never from the name or the sender's header. */
export async function toImageFile(data: Buffer, name: string): Promise<ImageFile> {
  if (!data.length) throw new ImageError('The file is empty.')
  if (data.length > MAX_IMAGE_BYTES) throw new ImageError(TOO_LARGE)
  const meta = await sharp(data)
    .metadata()
    .catch(() => undefined)
  const format = FORMATS[meta?.format === 'heif' && meta.compression === 'av1' ? 'avif' : (meta?.format ?? '')]
  if (!format) throw new ImageError('The file is not a supported image. Use JPEG, PNG, WebP, GIF or AVIF.')
  return { name: fileName(name, format.ext), data, size: data.length, mimetype: format.mimetype }
}

export async function imageFromSource(source: { url?: string; base64?: string; filename?: string }): Promise<ImageFile> {
  if (Boolean(source.url) === Boolean(source.base64)) throw new ImageError('Send exactly one of: url, base64.')
  if (source.url) {
    const { data, name } = await download(source.url)
    return toImageFile(data, source.filename || name)
  }
  const encoded = (source.base64 ?? '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/_-]+=*$/.test(encoded)) throw new ImageError('The base64 text is not valid.')
  return toImageFile(Buffer.from(encoded, 'base64'), source.filename || '')
}
