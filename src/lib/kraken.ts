import { TickerResponse, FundingRateResponse } from '../types/kraken'

export async function getTickers(signal?: AbortSignal): Promise<TickerResponse> {
  try {
    const response = await fetch('/api/tickers', { signal })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof Error) {
      console.error('Error fetching tickers:', error.message)
      throw new Error(`Failed to fetch tickers: ${error.message}`)
    }
    throw new Error('Failed to fetch tickers: Unknown error')
  }
}

export async function getFundingRates(symbol: string, signal?: AbortSignal): Promise<FundingRateResponse> {
  try {
    const response = await fetch(`/api/funding-rates?symbol=${encodeURIComponent(symbol)}`, { signal })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof Error) {
      console.error(`Error fetching funding rates for ${symbol}:`, error.message)
      throw new Error(`Failed to fetch funding rates for ${symbol}: ${error.message}`)
    }
    throw new Error(`Failed to fetch funding rates for ${symbol}: Unknown error`)
  }
}

export async function getCollateralTickers(signal?: AbortSignal): Promise<{ tickers: string[] }> {
  try {
    const response = await fetch('/api/collateral-tickers', { signal })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof Error) {
      console.error('Error fetching collateral tickers:', error.message)
      throw new Error(`Failed to fetch collateral tickers: ${error.message}`)
    }
    throw new Error('Failed to fetch collateral tickers: Unknown error')
  }
}
