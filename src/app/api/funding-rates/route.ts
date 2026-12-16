import { NextResponse } from 'next/server'
import { getCache } from '@vercel/functions'
import { createSummaryCache } from '@/server/summaryCache'
import { summarize } from '@/lib/funding'
import type { FundingRateResponse } from '@/types/kraken'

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

function historyFor(symbol: string) {
  let request = pending.get(symbol)
  if (!request) {
    request = loadHistory(symbol).finally(() => pending.delete(symbol))
    pending.set(symbol, request)
  }
  return request
}

const readSummary = createSummaryCache(getCache(), async symbol => {
  const { rates } = await historyFor(symbol)
  return summarize(rates, Date.now())
})

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')?.toUpperCase()
  if (!symbol || !/^[a-z0-9_-]{1,64}$/i.test(symbol)) {
    return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 })
  }
  try {
    if (searchParams.get('summary') !== '1') {
      return NextResponse.json(await historyFor(symbol), {
        headers: { 'X-Funding-Cache': 'BYPASS', 'Cache-Control': 'no-store' },
      })
    }
    const { summary, source } = await readSummary(symbol)
    return NextResponse.json(summary, {
      headers: { 'X-Funding-Cache': source, 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch funding rates' }, { status: 502 })
  }
}
