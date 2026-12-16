import { NextResponse } from 'next/server'
import { summarize, type Summary } from '@/lib/funding'
import type { FundingRateResponse } from '@/types/kraken'

const summaries = new Map<string, { expires: number, summary: Summary }>()
const pending = new Map<string, Promise<FundingRateResponse>>()

async function loadHistory(symbol: string) {
  const url = new URL('https://futures.kraken.com/derivatives/api/v4/historicalfundingrates')
  url.searchParams.set('symbol', symbol)
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error('Kraken request failed')
  const data: FundingRateResponse = await response.json()
  if (!Array.isArray(data.rates) || data.result === 'error') throw new Error('Invalid history')
  return data
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')
  if (!symbol || !/^[a-z0-9_-]{1,64}$/i.test(symbol)) {
    return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 })
  }
  const compact = searchParams.get('summary') === '1'
  const now = Date.now()
  const cached = summaries.get(symbol)
  if (compact && cached && cached.expires > now) return NextResponse.json(cached.summary)

  try {
    let history = pending.get(symbol)
    if (!history) {
      history = loadHistory(symbol).finally(() => pending.delete(symbol))
      pending.set(symbol, history)
    }
    const data = await history
    if (!compact) return NextResponse.json(data)
    const entry = summarize(data.rates, now)
    if (data.rates.length) summaries.set(symbol, entry)
    if (summaries.size > 500) {
      const oldest = summaries.keys().next().value
      if (oldest) summaries.delete(oldest)
    }
    return NextResponse.json(entry.summary)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch funding rates' }, { status: 502 })
  }
}
