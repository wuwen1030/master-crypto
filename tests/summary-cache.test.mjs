import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSummaryCache } from '../src/server/summaryCache.ts'
import { summarize } from '../src/lib/funding.ts'

const symbol = 'PF_XBTUSD'
const hour = 3600000

test('warm and cold instances share only summaries and overwrite one key on demand', async () => {
  let now = 10 * hour + 900000
  let loads = 0
  const writes = []
  const entries = new Map()
  const shared = {
    get: async key => entries.get(key),
    set: async (key, entry, { ttl }) => {
      writes.push(ttl)
      entries.set(key, structuredClone(entry))
    },
  }
  const instance = () => createSummaryCache(shared, async () => {
    loads++
    const timestamp = new Date(Math.floor(now / hour) * hour).toISOString()
    return summarize([{ timestamp, relativeFundingRate: loads }], now)
  }, () => now)
  const first = instance()
  await Promise.all(Array.from({length: 10}, () => first(symbol)))
  assert.deepEqual(writes, [2700])
  assert.equal((await first(symbol)).source, 'L1')
  const second = instance()
  assert.equal((await second(symbol)).source, 'L2')
  assert.equal(loads, 1)
  now = 11 * hour
  assert.equal((await second(symbol)).summary['1h'], 2)
  assert.equal((await first(symbol)).source, 'L2')
  now += 72 * hour
  assert.equal(loads, 2)
  assert.equal((await first(symbol)).summary['1h'], 3)
  assert.equal(entries.size, 1)
  assert.deepEqual(Object.keys([...entries.values()][0]).sort(), ['expires', 'summary'])
  assert.deepEqual(writes, [2700, 3600, 3600])
})

test('ignore expired shared entries even inside the rounded TTL', async () => {
  let now = 500
  let value
  const shared = { get: async () => value, set: async (_, entry) => { value = entry } }
  const read = createSummaryCache(shared, async () => ({
    summary: { '1h': now }, expires: now + 10,
  }), () => now)
  await read(symbol)
  now += 10
  assert.equal((await read(symbol)).summary['1h'], now)
})

test('failures and empty data do not poison later retries', async () => {
  let attempts = 0
  const offline = async () => { throw new Error('cache unavailable') }
  const read = createSummaryCache({get: offline, set: offline}, async () => {
    attempts++
    if (attempts === 1) throw new Error('upstream failed')
    return { summary: { '1h': attempts === 2 ? null : 0 }, expires: hour }
  }, () => 10)
  await assert.rejects(read(symbol), /upstream failed/)
  assert.equal((await read(symbol)).summary['1h'], null)
  assert.equal((await read(symbol)).summary['1h'], 0)
  assert.equal((await read(symbol)).source, 'L1')
  assert.equal(attempts, 3)
})
