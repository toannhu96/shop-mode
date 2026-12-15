import { describe, expect, test } from 'vitest'

import { isCurrencyUnconfirmed, resolveCurrency } from './resolve-currency'

describe('resolveCurrency', () => {
  test("the shopper's own choice wins over everything", () => {
    expect(resolveCurrency({ chosen: 'AUD', detected: 'USD', guessed: 'USD' })).toEqual({
      currency: 'AUD',
      source: 'chosen',
    })
  })

  test('the location wins over the device guess', () => {
    expect(resolveCurrency({ chosen: null, detected: 'CAD', guessed: 'USD' })).toEqual({
      currency: 'CAD',
      source: 'location',
    })
  })

  test('uses the device guess until the location is known', () => {
    expect(resolveCurrency({ chosen: null, detected: null, guessed: 'AUD' })).toEqual({
      currency: 'AUD',
      source: 'device',
    })
  })

  test('falls back to US dollars only when nothing else is known, and says so', () => {
    const resolved = resolveCurrency({ chosen: null, detected: null, guessed: null })
    expect(resolved).toEqual({ currency: 'USD', source: 'fallback' })
    expect(isCurrencyUnconfirmed(resolved.source)).toBe(true)
  })

  test.each([
    ['chosen', false],
    ['location', false],
    ['device', true],
    ['fallback', true],
  ] as const)('a currency from %s is unconfirmed: %s', (source, expected) => {
    expect(isCurrencyUnconfirmed(source)).toBe(expected)
  })
})
