'use client'

import { useState, useEffect, useMemo } from 'react'
import { DateRange } from 'react-day-picker'
import { addDays } from 'date-fns'
import { getTickers, getFundingRates } from '@/lib/kraken'
import { FundingRateChart } from '@/components/funding-chart'
import type { TimeSeriesPoint } from '@/components/ui/line-chart'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CalendarIcon } from '@radix-ui/react-icons'
import { format } from 'date-fns'
import { ChartSpline, ExternalLink } from 'lucide-react'
import { getShowOnlyFavorites, setShowOnlyFavorites as saveShowOnlyFavorites } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Ticker, FundingRate } from '@/types/kraken'
import { useSession } from '@/hooks/useSession'
import { useFavorites } from '@/hooks/useFavorites'
import { useRouter } from 'next/navigation'

import { dailyStats } from "@/lib/funding"
import { useIsMobile } from "@/hooks/use-mobile"

export default function FundingDatePage() {
  const mobile = useIsMobile()
  const [message, setMessage] = useState("Loading contracts…")
  const [tickers, setTickers] = useState<Ticker[]>([])
  const [selectedPairs, setSelectedPairs] = useState<string[]>([])
  const [history, setHistory] = useState<TimeSeriesPoint[]>([])
  const [dateRange, setDateRange] = useState<DateRange>({
    from: addDays(new Date(), -7),
    to: new Date(),
  })
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false)
  const { user } = useSession()
  const { favorites } = useFavorites()
  const router = useRouter()

  useEffect(() => {
    getTickers().then((data) => {
      const perpetuals = data.tickers
        .filter((t: Ticker) => t.tag === 'perpetual')
        .sort((a, b) => a.symbol.localeCompare(b.symbol))
      setTickers(perpetuals)
      setMessage("Select a contract to see its daily funding rates.")
    }).catch(() => setMessage("Contracts unavailable. Refresh to retry."))
  }, [])

  useEffect(() => {
    if (!selectedPairs.length) return
    const controller = new AbortController()
    setMessage("Loading history…")
    setHistory([])
    Promise.all(selectedPairs.map(async symbol => {
      const { rates } = await getFundingRates(symbol, controller.signal)
      return { symbol, rates }
    })).then(results => {
      if (controller.signal.aborted) return
      setHistory(aggregateDays(results))
      setMessage("No funding rates in this date range.")
    }).catch(() => {
      if (!controller.signal.aborted) setMessage("History unavailable. Try a different contract or refresh.")
    })
    return () => controller.abort()
  }, [selectedPairs])

  const rates = useMemo(() => {
    const from = dateRange.from ? new Date(dateRange.from).setHours(0, 0, 0, 0) : -Infinity
    const to = dateRange.to ? new Date(dateRange.to).setHours(23, 59, 59, 999) : Infinity
    return history.filter(day => day.dateTs >= from && day.dateTs <= to)
  }, [dateRange, history])

  const stats = useMemo(() => rates.length ? selectedPairs.map(symbol => ({
    symbol, ...dailyStats(rates.map(day => day[symbol]).filter(Number.isFinite))
  })) : [], [rates, selectedPairs])

  useEffect(() => {
    setShowOnlyFavorites(!!user && getShowOnlyFavorites())
  }, [user])

  const filteredSymbols = useMemo(() => {
    if (!showOnlyFavorites) return tickers
    return tickers.filter(symbol => favorites.has(symbol.symbol))
  }, [tickers, showOnlyFavorites, favorites])

  const handleShowOnlyFavoritesChange = (checked: boolean) => {
    if (checked && !user) {
      router.push(`/login?redirect=${encodeURIComponent('/funding-rate/trend')}`)
      return
    }
    setShowOnlyFavorites(checked)
    saveShowOnlyFavorites(checked)
  }

  return (
    <div className="trend">
      <h1 className="mb-5">Funding trends</h1>
      <div className="flex flex-wrap items-center gap-3">
        <div className="contents">
          <Select
            value={selectedPairs.join(',')}
            onValueChange={(value) => setSelectedPairs(value ? value.split(',') : [])}
          >
            <SelectTrigger className="sm:w-[180px]">
              <SelectValue placeholder="Select pairs" />
            </SelectTrigger>
            <SelectContent>
              {filteredSymbols.map((symbol) => (
                <SelectItem key={symbol.symbol} value={symbol.symbol}>
                  {symbol.symbol}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <Checkbox
              id="showFavorites"
              checked={showOnlyFavorites}
              onCheckedChange={(checked) => handleShowOnlyFavoritesChange(checked as boolean)}
            />
            <label htmlFor="showFavorites" className="text-sm whitespace-nowrap">
              Show Favorites Only
            </label>
          </div>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.open('/symbols', '_blank')}
                className="gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Manage Favorites
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Open symbols page to manage favorites</p>
            </TooltipContent>
          </Tooltip>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateRange.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, 'LLL dd, y')} -{' '}
                    {format(dateRange.to, 'LLL dd, y')}
                  </>
                ) : (
                  format(dateRange.from, 'LLL dd, y')
                )
              ) : (
                <span>Pick a date</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={dateRange}
              onSelect={(range) => setDateRange(range || { from: undefined, to: undefined })}
              numberOfMonths={mobile ? 1 : 2}
            />
          </PopoverContent>
        </Popover>
      </div>

      {stats.length > 0 && (
        <div className="mt-6">
          <h3 className="text-xl font-bold mb-6">Statistics Overview</h3>
          <div className="space-y-6">
            {stats.map((stat) => (
              <Card key={stat.symbol} className="statistics">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold text-center text-primary">
                    {stat.symbol}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* 响应式网格：小屏幕2列3行，超宽屏6列1行 */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Total
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {(stat.total * 100).toFixed(4)}%
                      </div>
                    </div>
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Average
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {(stat.average * 100).toFixed(4)}%
                      </div>
                    </div>
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Positive<br className="lg:hidden" /> Days
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {stat.positiveDays}
                      </div>
                    </div>
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Negative<br className="lg:hidden" /> Days
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {stat.negativeDays}
                      </div>
                    </div>
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Daily<br className="lg:hidden" /> Max
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {(stat.maxValue * 100).toFixed(4)}%
                      </div>
                    </div>
                    <div className="text-center p-2 lg:p-3 bg-muted rounded-lg">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 leading-tight">
                        Daily<br className="lg:hidden" /> Min
                      </div>
                      <div className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                        {(stat.minValue * 100).toFixed(4)}%
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        {rates.length > 0 ? (
          <div className="panel p-2 sm:p-6"><FundingRateChart data={rates} lines={selectedPairs} /></div>
        ) : (
          <div role="status" className="panel grid justify-items-center gap-4 px-4 py-20 text-center text-muted-foreground">
            <ChartSpline size={40} className="text-primary" />{message}
          </div>
        )}
      </div>
    </div>
  )
}

function aggregateDays(results: { symbol: string; rates: FundingRate[] }[]) {
  const days = new Map<number, TimeSeriesPoint>()
  for (const { symbol, rates } of results) {
    for (const { timestamp, relativeFundingRate } of rates) {
      const dateTs = new Date(timestamp).setHours(0, 0, 0, 0)
      if (!Number.isFinite(dateTs) || !Number.isFinite(relativeFundingRate)) continue
      const day: TimeSeriesPoint = days.get(dateTs) ?? { dateTs }
      day[symbol] = (day[symbol] ?? 0) + relativeFundingRate
      days.set(dateTs, day)
    }
  }
  return Array.from(days.values()).sort((a, b) => a.dateTs - b.dateTs)
}
