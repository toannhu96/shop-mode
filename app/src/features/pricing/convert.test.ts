import { describe, expect, test } from 'vitest'

import { fiatToToken, formatTokenAmount, tokenToFiat } from './convert'

const rates = { fiatPerUsdc: { USD: 1, VND: 26000, EUR: 0.92 } }

describe('fiatToToken', () => {
  test('converts a local price into USDC', () => {
    expect(fiatToToken({ amount: 52000, currency: 'VND', tokenUsd: 1, ...rates })).toBeCloseTo(2, 6)
  })

  test('converts a local price into a volatile token through its USD price', () => {
    expect(fiatToToken({ amount: 52000, currency: 'VND', tokenUsd: 160, ...rates })).toBeCloseTo(0.0125, 6)
  })

  test('accounts for USDC trading slightly off one dollar', () => {
    const offPeg = { fiatPerUsdc: { USD: 0.99, EUR: 0.9108 } }

    // 9.108 EUR = 10 USDC = 9.90 USD = 0.99 of a $10 token
    expect(fiatToToken({ amount: 9.108, currency: 'EUR', tokenUsd: 10, ...offPeg })).toBeCloseTo(0.99, 6)
  })

  test.each([
    ['the currency has no rate', { amount: 10, currency: 'JPY', tokenUsd: 1 }],
    ['the token has no price', { amount: 10, currency: 'USD', tokenUsd: 0 }],
    ['the token price is not a number', { amount: 10, currency: 'USD', tokenUsd: Number.NaN }],
    ['the amount is negative', { amount: -1, currency: 'USD', tokenUsd: 1 }],
  ])('returns null when %s', (_label, input) => {
    expect(fiatToToken({ ...input, ...rates })).toBeNull()
  })
})

describe('formatTokenAmount', () => {
  test.each([
    [0, '0'],
    [2, '2.00'],
    [1234.5678, '1,234.57'],
    [12.3456, '12.35'],
    [0.0125, '0.0125'],
    [0.000012346, '0.00001235'],
    [0.5, '0.50'],
    [0.999999, '1.00'],
  ])('shows %s as %s', (value, expected) => {
    expect(formatTokenAmount(value)).toBe(expected)
  })
})

describe('tokenToFiat', () => {
  test('is the reverse of fiatToToken', () => {
    const fiatPerUsdc = { USD: 1, VND: 25_000 }
    const tokenAmount = fiatToToken({ amount: 50_000, currency: 'VND', fiatPerUsdc, tokenUsd: 200 }) ?? 0

    expect(tokenToFiat({ tokenAmount, tokenUsd: 200, currency: 'VND', fiatPerUsdc })).toBeCloseTo(50_000)
  })

  test('has no answer for a currency without a rate', () => {
    expect(tokenToFiat({ tokenAmount: 1, tokenUsd: 200, currency: 'XYZ', fiatPerUsdc: { USD: 1 } })).toBeNull()
  })
})
