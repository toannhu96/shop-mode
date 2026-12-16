import { describe, expect, test } from 'vitest'

import { coinIdsFor, coinPricesByMint } from './stablecoins.js'

const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
const SOL_MINT = 'So11111111111111111111111111111111111111112'

describe('coinIdsFor', () => {
  test('maps missing stablecoin mints to their CoinGecko coin ids, once each', () => {
    expect(coinIdsFor([USDT_MINT, USDC_MINT, USDC_MINT])).toEqual(['tether', 'usd-coin'])
  })

  test('has nothing to look up for other tokens', () => {
    expect(coinIdsFor([SOL_MINT])).toEqual([])
  })
})

describe('coinPricesByMint', () => {
  test('reads the price and daily change of each missing stablecoin', () => {
    const prices = coinPricesByMint([USDC_MINT], { 'usd-coin': { usd: 0.9997, usd_24h_change: 0.02 } })
    expect(prices.get(USDC_MINT)).toEqual({ usd: 0.9997, change24hPct: 0.02 })
  })

  test('keeps a price whose daily change is missing', () => {
    const prices = coinPricesByMint([USDC_MINT], { 'usd-coin': { usd: 1 } })
    expect(prices.get(USDC_MINT)).toEqual({ usd: 1, change24hPct: null })
  })

  test.each([
    ['an empty body', {}],
    ['a null body', null],
    ['a price of zero', { 'usd-coin': { usd: 0 } }],
    ['a price that is not a number', { 'usd-coin': { usd: '1' } }],
  ])('gives no price for %s', (_label, body) => {
    expect(coinPricesByMint([USDC_MINT], body).has(USDC_MINT)).toBe(false)
  })
})
