import { getCurrentUserFromCookies } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { getCollateralTickers, addCollateral, removeCollateral, replaceCollateral } from '@/server/collateralStore'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const tickers = await getCollateralTickers()
    return NextResponse.json({ tickers })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch collateral tickers' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!await getCurrentUserFromCookies()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await request.json().catch(() => ({}))
    const symbol = typeof body?.symbol === 'string' ? body.symbol : ''
    if (!/^PF_[A-Z0-9]+USD$/i.test(symbol)) return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 })

    const tickers = await addCollateral(symbol)
    return NextResponse.json({ tickers })
  } catch {
    return NextResponse.json({ error: 'Failed to add collateral' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!await getCurrentUserFromCookies()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { searchParams } = new URL(request.url)
    const symbol = searchParams.get('symbol') || ''
    if (!/^PF_[A-Z0-9]+USD$/i.test(symbol)) return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 })

    const tickers = await removeCollateral(symbol)
    return NextResponse.json({ tickers })
  } catch {
    return NextResponse.json({ error: 'Failed to remove collateral' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  if (!await getCurrentUserFromCookies()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await request.json().catch(() => ({}))
    const list = body?.tickers
    if (!Array.isArray(list) || !list.every(s => typeof s === 'string' && /^PF_[A-Z0-9]+USD$/i.test(s))) {
      return NextResponse.json({ error: 'Invalid tickers' }, { status: 400 })
    }
    const tickers = await replaceCollateral(list)
    return NextResponse.json({ tickers })
  } catch {
    return NextResponse.json({ error: 'Failed to replace collateral' }, { status: 500 })
  }
}
