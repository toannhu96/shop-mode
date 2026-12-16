import { describe, expect, test } from 'vitest'

import { fiatToToken, formatTokenAmount } from './convert'
import { DEFAULT_TOKENS } from './tokens'
import { usdPricesByMint } from './usd-prices'

const SOL = DEFAULT_TOKENS.find((token) => token.symbol === 'SOL')!.mint
const USDC = DEFAULT_TOKENS.find((token) => token.symbol === 'USDC')!.mint

describe('usdPricesByMint', () => {
  test('keeps the prices the server sent', () => {
    const prices = usdPricesByMint([{ mint: SOL, usd: 87 }, { mint: USDC, usd: 0.9998 }], { USD: 1 })
    expect(prices.get(SOL)).toBe(87)
    expect(prices.get(USDC)).toBe(0.9998)
  })

  test('fills in USDC from the USD rate when the server left it out', () => {
    const prices = usdPricesByMint([{ mint: SOL, usd: 87 }], { USD: 0.9997, AUD: 1.58 })
    expect(prices.get(USDC)).toBe(0.9997)
  })

  test('has no USDC price when there is no USD rate either', () => {
    expect(usdPricesByMint([{ mint: SOL, usd: 87 }], null).has(USDC)).toBe(false)
    expect(usdPricesByMint(undefined, { AUD: 1.58 }).has(USDC)).toBe(false)
  })
})

/**
 * The dApp Store review of 1.1.1: an A$54 item showed 0.62 SOL, but with USDC picked the basket fell
 * back to the local price, because the price server sent no USDC price. It should be about 34 USDC.
 */
describe('the reviewer\'s A$54 basket in USDC', () => {
  const fiatPerUsdc = { USD: 1, AUD: 1.58 }

  test('comes to about 34 USDC when the server sends no USDC price', () => {
    const tokenUsd = usdPricesByMint([{ mint: SOL, usd: 55.27 }], fiatPerUsdc).get(USDC)
    expect(tokenUsd).toBeDefined()

    const usdc = fiatToToken({ amount: 54, currency: 'AUD', fiatPerUsdc, tokenUsd: tokenUsd! })
    expect(usdc).toBeCloseTo(34.18, 2)
    expect(formatTokenAmount(usdc!)).toBe('34.18')
  })

  test('still shows the SOL figure beside it', () => {
    const tokenUsd = usdPricesByMint([{ mint: SOL, usd: 55.27 }], fiatPerUsdc).get(SOL)!
    expect(fiatToToken({ amount: 54, currency: 'AUD', fiatPerUsdc, tokenUsd })).toBeCloseTo(0.618, 3)
  })
})
