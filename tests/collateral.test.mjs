import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collateralAssets, defaultSymbols, additionsV2 } from '../src/server/collateralDefaults.ts'

test('global Multi-M assets map to distinct Kraken USD perpetuals', () => {
  assert.equal(new Set(collateralAssets).size, 65)
  assert.equal(defaultSymbols.length, 57)
  assert.equal(new Set(defaultSymbols).size, 57)
  assert.ok(defaultSymbols.every(symbol => /^PF_[A-Z0-9]+USD$/.test(symbol)))
  assert.ok(defaultSymbols.includes('PF_XBTUSD'))
  assert.ok(!defaultSymbols.includes('PF_BTCUSD'))
  assert.ok(defaultSymbols.includes('PF_GOOGLXUSD'))
  assert.ok(collateralAssets.includes('DAI') && !defaultSymbols.includes('PF_DAIUSD'))
  assert.ok(additionsV2.every(symbol => defaultSymbols.includes(symbol)))
})
