const store = new Map<string, { count: number; until: number }>()

/** Counts attempts in memory. Enough here: there is no account and no stored data to protect, only the AI key and the server's time. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  if (store.size > 5000) for (const [k, e] of store) if (e.until < now) store.delete(k)
  const entry = store.get(key)
  if (!entry || entry.until < now) {
    store.set(key, { count: 1, until: now + windowMs })
    return true
  }
  entry.count += 1
  return entry.count <= limit
}

/** The address that the nearest proxy saw. Earlier entries of the header can be made up by the visitor. */
export const getClientIP = (req: Request): string => req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'

/** Another site must not spend this site's AI credit. */
export const fromElsewhere = (req: Request): boolean => !['same-origin', 'none', null].includes(req.headers.get('sec-fetch-site'))
