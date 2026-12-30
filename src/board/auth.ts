import { createHash, timingSafeEqual } from 'crypto'
import fileHashes from './key-hashes.json'

/** Only SHA-256 hashes of the 256-bit random keys. The keys themselves are never in the repo. */
export interface KeyHashes {
  agent: string[]
  people: { board: string; author: string; hash: string }[]
}

export type Caller = { role: 'agent' } | { role: 'owner'; board: string; author: string }

export const hashKey = (key: string): string => createHash('sha256').update(key).digest('hex')

/** `BOARD_KEY_HASHES` (same JSON) replaces the file, to change keys without a new build. */
export function loadHashes(env = process.env.BOARD_KEY_HASHES): KeyHashes {
  return env ? (JSON.parse(env) as KeyHashes) : fileHashes
}

const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a, 'hex'), Buffer.from(b, 'hex')]
  return x.length === 32 && y.length === 32 && timingSafeEqual(x, y)
}

/** Who holds the key of an `Authorization: Bearer …` header. Compares with every hash, without stopping early. */
export function identify(header: string | null, hashes: KeyHashes): Caller | undefined {
  const key = /^Bearer ([\w-]{43})$/.exec(header ?? '')?.[1]
  if (!key) return undefined
  const hash = hashKey(key)
  let caller: Caller | undefined
  for (const agent of hashes.agent) if (same(agent, hash)) caller = { role: 'agent' }
  for (const { board, author, hash: known } of hashes.people) if (same(known, hash)) caller = { role: 'owner', board, author }
  return caller
}
