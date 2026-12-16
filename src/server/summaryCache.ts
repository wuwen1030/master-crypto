import type { RuntimeCache } from '@vercel/functions'
import type { Summary } from '../lib/funding'

type Entry = { summary: Summary; expires: number }
type Result = { summary: Summary; source: 'L1' | 'L2' | 'MISS' }

function isFresh(value: unknown, now: number): value is Entry {
  const entry = value as Partial<Entry> | null
  return typeof entry?.expires === 'number' && entry.expires > now &&
    !!entry.summary && typeof entry.summary === 'object' &&
    Object.values(entry.summary).some(Number.isFinite)
}

// One fixed key per contract. The exact expiry can precede the next UTC hour
// when an observation rolls out of a window. The provider TTL rounds to seconds.
export function createSummaryCache(
  shared: Pick<RuntimeCache, 'get' | 'set'>,
  load: (symbol: string) => Promise<Entry>,
  clock: () => number = Date.now,
) {
  const local = new Map<string, Entry>()
  const pending = new Map<string, Promise<Result>>()

  function remember(symbol: string, entry: Entry) {
    local.set(symbol, entry)
    if (local.size > 500) {
      const oldest = local.keys().next().value
      if (oldest) local.delete(oldest)
    }
  }

  async function resolve(symbol: string): Promise<Result> {
    const key = `funding-summary:v1:${symbol}`
    try {
      const cached = await shared.get(key)
      if (isFresh(cached, clock())) {
        remember(symbol, cached)
        return { summary: cached.summary, source: 'L2' }
      }
    } catch {
      console.warn('Funding summary cache read failed')
    }

    const entry = await load(symbol)
    const now = clock()
    if (isFresh(entry, now)) {
      remember(symbol, entry)
      try {
        await shared.set(key, entry, { ttl: Math.ceil((entry.expires - now) / 1000) })
      } catch {
        console.warn('Funding summary cache write failed')
      }
    }
    return { summary: entry.summary, source: 'MISS' }
  }

  return async function read(symbol: string): Promise<Result> {
    const cached = local.get(symbol)
    if (isFresh(cached, clock())) return { summary: cached.summary, source: 'L1' }
    let request = pending.get(symbol)
    if (!request) {
      request = resolve(symbol).finally(() => pending.delete(symbol))
      pending.set(symbol, request)
    }
    return request
  }
}
