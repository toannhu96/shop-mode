import { describe, expect, test } from 'vitest'

import { flagForCurrency } from './currency-flag'

describe('flagForCurrency', () => {
  test('gives the flag of the country that uses the currency', () => {
    expect(flagForCurrency('VND')).toBe('🇻🇳')
    expect(flagForCurrency('USD')).toBe('🇺🇸')
    expect(flagForCurrency('JPY')).toBe('🇯🇵')
  })

  test('gives the European Union flag for the euro', () => {
    expect(flagForCurrency('EUR')).toBe('🇪🇺')
  })

  test('accepts lower-case currency codes', () => {
    expect(flagForCurrency('vnd')).toBe('🇻🇳')
  })

  test('returns null for a currency it does not know', () => {
    expect(flagForCurrency('XYZ')).toBeNull()
    expect(flagForCurrency('')).toBeNull()
  })
})
