import { describe, expect, it } from 'vitest'

import { decimalToBaseUnits, resolvePaymentAmount, toDecimalTextRoundedUp } from './payment-amount'

describe('decimalToBaseUnits', () => {
  it('converts whole and fractional amounts without float rounding', () => {
    expect(decimalToBaseUnits('1', 9)).toBe(1_000_000_000n)
    expect(decimalToBaseUnits('0.000000001', 9)).toBe(1n)
    expect(decimalToBaseUnits('12.5', 6)).toBe(12_500_000n)
    expect(decimalToBaseUnits('0.1', 9)).toBe(100_000_000n)
  })

  it('refuses more decimals than the token has, instead of silently truncating', () => {
    expect(() => decimalToBaseUnits('0.0000001', 6)).toThrow(/decimals/)
  })

  it('refuses text that is not a plain non-negative decimal', () => {
    expect(() => decimalToBaseUnits('-1', 9)).toThrow()
    expect(() => decimalToBaseUnits('1e3', 9)).toThrow()
    expect(() => decimalToBaseUnits('', 9)).toThrow()
  })
})

describe('toDecimalTextRoundedUp', () => {
  it('rounds up to the token precision so the shop is never underpaid', () => {
    expect(toDecimalTextRoundedUp(0.1234561, 6)).toBe('0.123457')
    expect(toDecimalTextRoundedUp(2, 6)).toBe('2')
    expect(toDecimalTextRoundedUp(0.000000001, 9)).toBe('0.000000001')
  })

  it('keeps exact values exact', () => {
    expect(toDecimalTextRoundedUp(1.5, 2)).toBe('1.5')
  })
})

describe('resolvePaymentAmount', () => {
  const market = { fiatPerUsdc: { USD: 1, VND: 25_000 }, tokenUsd: 200 }

  it('uses the amount the till asked for when the QR has one', () => {
    const result = resolvePaymentAmount({ requested: '0.25', basket: null, decimals: 9, ...market })

    expect(result).toEqual({ amount: '0.25', source: 'till' })
  })

  it('fills in the basket total, converted with CoinGecko prices, when the QR leaves the amount open', () => {
    // 50,000 VND = 2 USDC = 0.01 SOL at $200
    const result = resolvePaymentAmount({
      requested: null,
      basket: { amount: 50_000, currency: 'VND' },
      decimals: 9,
      ...market,
    })

    expect(result).toEqual({ amount: '0.01', source: 'basket' })
  })

  it('has nothing to pay when the QR has no amount and the basket is empty', () => {
    expect(resolvePaymentAmount({ requested: null, basket: null, decimals: 9, ...market })).toBeNull()
  })

  it('cannot fill in an amount while live prices are unavailable', () => {
    const result = resolvePaymentAmount({
      requested: null,
      basket: { amount: 50_000, currency: 'VND' },
      decimals: 9,
      fiatPerUsdc: null,
      tokenUsd: null,
    })

    expect(result).toBeNull()
  })

  it('treats a zero amount as nothing to pay', () => {
    expect(resolvePaymentAmount({ requested: '0', basket: null, decimals: 9, ...market })).toBeNull()
  })
})
