// Run with Node 22.18+ using node --test tests/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarize, dailyStats, timeRangeToHours } from '../src/lib/funding.ts'
import { marketRedirect } from '../src/lib/redirect.ts'

const now = Date.parse('2026-01-20T10:15:00Z')
const rate = (age, value) => ({
  timestamp: new Date(now - age * 3600000).toISOString(),
  relativeFundingRate: value,
})

test('unsorted observations match independent rolling windows including boundaries', () => {
  const observations = [rate(8640, 3), rate(1, 1), rate(8641, 5), rate(2, -1), rate(24, 4)]
  const { summary, expires } = summarize(observations, now)
  for (const [key, hours] of Object.entries(timeRangeToHours)) {
    const expected = observations.filter(r => now - Date.parse(r.timestamp) <= hours * 3600000)
      .reduce((sum, r) => sum + r.relativeFundingRate, 0)
    assert.equal(summary[key], expected)
  }
  assert.equal(expires, now + 1)
})

test('distinguish a true zero from missing, malformed or future observations', () => {
  const { summary } = summarize([rate(-1, 1), rate(0, NaN), rate(3, 0)], now)
  assert.equal(summary['1h'], null)
  assert.equal(summary['4h'], 0)
  assert.equal(summarize([], now).summary['360d'], null)
})

test('preserve small rates until percentage formatting', () => {
  const stats = dailyStats([0.000012, -0.000004])
  assert.equal((stats.total * 100).toFixed(4), '0.0008')
  assert.equal((stats.average * 100).toFixed(4), '0.0004')
  assert.equal(stats.positiveDays, 1)
  assert.equal(stats.negativeDays, 1)
})

test('auth returns to known market routes', () => {
  assert.equal(marketRedirect('/funding-rate/trend'), '/funding-rate/trend')
  assert.equal(marketRedirect(null), '/')
  assert.equal(marketRedirect('https://example.org'), '/')
})
