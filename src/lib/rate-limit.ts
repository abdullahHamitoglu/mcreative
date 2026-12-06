const MAX_KEYS = 5000

/** Fixed-window limiter in memory: enough for one server process; it resets on restart. */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>()

  return (key: string, now = Date.now()): boolean => {
    if (hits.size >= MAX_KEYS) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
      if (hits.size >= MAX_KEYS) hits.clear()
    }
    const current = hits.get(key)
    const next = current && current.resetAt > now ? { ...current, count: current.count + 1 } : { count: 1, resetAt: now + windowMs }
    hits.set(key, next)
    return next.count <= max
  }
}
