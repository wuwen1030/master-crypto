// Kraken global Multi-M, article updated 2026-11-16. EEA rules differ.
// https://support.kraken.com/articles/4843323030164-derivatives-collateral-currencies
export const collateralAssets = [
  'AUD', 'GBP', 'CAD', 'EUR', 'USD',
  'DAI', 'EURC', 'USDG', 'XAUT', 'USDT', 'USDC',
  'AAVE', 'ALGO', 'ARB', 'AVAX', 'BTC', 'TAO', 'ADA', 'TIA', 'LINK', 'ATOM',
  'CRV', 'MANA', 'DOGE', 'WIF', 'ENA', 'ETH', 'FARTCOIN', 'FET', 'FIL', 'HYPE',
  'INJ', 'KAS', 'KSM', 'LTC', 'MINA', 'NEAR', 'ONDO', 'PAXG', 'PEPE', 'DOT',
  'RENDER', 'XRP', 'SEI', 'SHIB', 'SOL', 'SPX', 'STX', 'XLM', 'SUI', 'XTZ',
  'GRT', 'RUNE', 'TRX', 'UNI',
  'GOOGLx', 'AAPLx', 'CRCLx', 'QQQx', 'NVDAx', 'HOODx', 'GLDx', 'SPYx', 'MSTRx', 'TSLAx',
]

// No active PF_…USD perpetual in https://futures.kraken.com/derivatives/api/v4/tickers
// on 2026-12-16. These are still valid collateral currencies.
const unmatched = new Set(['AUD', 'CAD', 'USD', 'DAI', 'EURC', 'USDG', 'KSM', 'MINA'])

export const defaultSymbols = collateralAssets
  .filter(asset => !unmatched.has(asset))
  .map(asset => `PF_${asset === 'BTC' ? 'XBT' : asset.toUpperCase()}USD`)

// Apply only additions to existing lists. Transfer BTC separately if it was enabled.
export const additionsV2 = [
  'EUR', 'GBP', 'HYPE', 'XAUT', 'GOOGLX', 'AAPLX', 'CRCLX', 'QQQX', 'NVDAX',
  'HOODX', 'GLDX', 'SPYX', 'MSTRX', 'TSLAX',
].map(asset => `PF_${asset}USD`)
