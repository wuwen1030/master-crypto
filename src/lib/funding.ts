export const timeRangeToHours = {
  '1h': 1, '2h': 2, '4h': 4, '8h': 8, '12h': 12,
  '1d': 24, '7d': 168, '14d': 336, '30d': 720,
  '90d': 2160, '180d': 4320, '360d': 8640,
}

export type Summary = Record<string, number | null>
type Rate = {timestamp: string, relativeFundingRate: number}
const ranges = Object.entries(timeRangeToHours).sort((a, b) => a[1] - b[1])

// Assign each observation to its shortest window, then accumulate wider windows.
export function summarize(rates: Rate[], now: number) {
  const hour = 3600000
  let expires = (Math.floor(now / hour) + 1) * hour
  const buckets = ranges.map(() => 0)
  const counts = ranges.map(() => 0)
  for (const {timestamp, relativeFundingRate} of rates) {
    const age = now - Date.parse(timestamp)
    if (!Number.isFinite(age) || age < 0 || !Number.isFinite(relativeFundingRate)) continue
    const index = ranges.findIndex(([, hours]) => age <= hours * 3600000)
    if (index < 0) continue
    // Invalidate at the next window boundary, or when Kraken publishes a new hour.
    expires = Math.min(expires, now - age + ranges[index][1] * hour + 1)
    buckets[index] += relativeFundingRate
    counts[index]++
  }
  let sum = 0, count = 0
  const result: Summary = {}
  ranges.forEach(([key], index) => {
    sum += buckets[index]
    count += counts[index]
    result[key] = count ? sum : null
  })
  return { summary: result, expires }
}

export function dailyStats(values: number[]) {
  let total = 0, positiveDays = 0, negativeDays = 0
  let maxValue = -Infinity, minValue = Infinity
  for (const value of values) {
    total += value
    if (value > 0) positiveDays++
    if (value < 0) negativeDays++
    maxValue = Math.max(maxValue, value)
    minValue = Math.min(minValue, value)
  }
  return {
    total, average: values.length ? total / values.length : 0,
    positiveDays, negativeDays,
    maxValue: values.length ? maxValue : 0,
    minValue: values.length ? minValue : 0,
  }
}
