import { ensureSchema, getSql } from '@/lib/db'
import { defaultSymbols, additionsV2 } from './collateralDefaults'

const SYMBOL_RE = /^PF_[A-Z0-9]+USD$/

type CollateralRow = { symbol: string }

let collateralSeeded = false

function normalizeSymbol(symbol: string) {
  return symbol.toUpperCase()
}

async function ensureCollateralSeed() {
  await ensureSchema()
  const sql = getSql()
  if (collateralSeeded) return sql

  // A persistent revision prevents cold starts from undoing manual edits.
  await sql.transaction([
    sql`CREATE TABLE IF NOT EXISTS collateral_seed (id BOOLEAN PRIMARY KEY)`,
    sql`ALTER TABLE collateral_seed ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1`,
    sql`
      WITH first_seed AS (
        INSERT INTO collateral_seed (id) VALUES (TRUE)
        ON CONFLICT DO NOTHING RETURNING id
      )
      INSERT INTO collateral_tickers (symbol)
      SELECT unnest(${defaultSymbols}::text[]) FROM first_seed
      WHERE NOT EXISTS (SELECT 1 FROM collateral_tickers)
      ON CONFLICT DO NOTHING
    `,
    sql`
      WITH upgrade AS (
        UPDATE collateral_seed SET revision = 2 WHERE id AND revision < 2
        RETURNING id
      ), retired AS (
        DELETE FROM collateral_tickers
        WHERE symbol IN ('PF_BTCUSD', 'PF_DAIUSD', 'PF_KSMUSD', 'PF_MINAUSD')
          AND EXISTS (SELECT 1 FROM upgrade)
        RETURNING symbol
      )
      INSERT INTO collateral_tickers (symbol)
      SELECT unnest(${additionsV2}::text[]) FROM upgrade
      WHERE EXISTS (SELECT 1 FROM collateral_tickers)
      UNION ALL
      SELECT 'PF_XBTUSD' FROM retired WHERE symbol = 'PF_BTCUSD'
      ON CONFLICT DO NOTHING
    `,
  ])

  collateralSeeded = true
  return sql
}

async function fetchCollateralTickers(sql: ReturnType<typeof getSql>) {
  const rows = (await sql`
    SELECT symbol
    FROM collateral_tickers
    ORDER BY symbol
  `) as CollateralRow[]

  return rows.map((row) => row.symbol)
}

export async function getCollateralTickers(): Promise<string[]> {
  const sql = await ensureCollateralSeed()
  return fetchCollateralTickers(sql)
}

export async function addCollateral(symbol: string): Promise<string[]> {
  const sql = await ensureCollateralSeed()
  const normalized = normalizeSymbol(symbol)
  if (!SYMBOL_RE.test(normalized)) throw new Error(`Invalid symbol format: ${symbol}. Expected format: PF_XXXUSD`)

  await sql`
    INSERT INTO collateral_tickers (symbol)
    VALUES (${normalized})
    ON CONFLICT (symbol) DO NOTHING
  `

  return fetchCollateralTickers(sql)
}

export async function removeCollateral(symbol: string): Promise<string[]> {
  const sql = await ensureCollateralSeed()
  const normalized = normalizeSymbol(symbol)
  if (!SYMBOL_RE.test(normalized)) throw new Error(`Invalid symbol format: ${symbol}. Expected format: PF_XXXUSD`)

  await sql`
    DELETE FROM collateral_tickers
    WHERE symbol = ${normalized}
  `

  return fetchCollateralTickers(sql)
}

export async function replaceCollateral(tickers: string[]): Promise<string[]> {
  const sql = await ensureCollateralSeed()
  const normalized = Array.from(
    new Set(
      (tickers || [])
        .filter(Boolean)
        .map((s) => normalizeSymbol(s))
        .filter((s) => SYMBOL_RE.test(s))
    )
  )

  await sql.transaction([
    sql`DELETE FROM collateral_tickers`,
    sql`INSERT INTO collateral_tickers (symbol) SELECT unnest(${normalized}::text[])`,
  ])

  return fetchCollateralTickers(sql)
}
