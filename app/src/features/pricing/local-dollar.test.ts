import { describe, expect, test } from 'vitest'

import { fiatToToken } from './convert'
import { guessCurrencyFromDevice } from './guess-currency'
import { parsePrice } from './parse-price'
import { resolveCurrency } from './resolve-currency'

/**
 * The dApp Store review of 1.1.0: on a phone where one USDC was worth about 1.5 local dollars, a
 * "$9.99" tag came out as 9.99 USDC and "$49.99" as 49.99 USDC, because "$" was read as US dollars.
 */
const fiatPerUsdc = { USD: 1, AUD: 1.5, CAD: 1.38, NZD: 1.72 }
const USDC_USD = 1

function tagToUsdc(tag: string, device: { locale: string; timeZone: string }, detected: string | null = null) {
  const { currency } = resolveCurrency({ chosen: null, detected, guessed: guessCurrencyFromDevice(device) })
  const price = parsePrice(tag, { defaultCurrency: currency })
  if (!price) throw new Error(`no price read from ${tag}`)
  return { currency: price.currency, usdc: fiatToToken({ ...price, fiatPerUsdc, tokenUsd: USDC_USD }) }
}

describe('a "$" tag where the local dollar is not the US dollar', () => {
  const sydneyPhone = { locale: 'en-US', timeZone: 'Australia/Sydney' }

  test.each([
    ['$9.99', 6.66],
    ['$49.99', 33.33],
  ])('%s in Australia is about %s USDC, not the same number of USDC', (tag, expected) => {
    const { currency, usdc } = tagToUsdc(tag, sydneyPhone)
    expect(currency).toBe('AUD')
    expect(usdc).toBeCloseTo(expected, 2)
  })

  test.each([
    ['$9.99', 7.24],
    ['$49.99', 36.22],
  ])('%s in Canada is about %s USDC', (tag, expected) => {
    const { currency, usdc } = tagToUsdc(tag, { locale: 'en-US', timeZone: 'America/Toronto' })
    expect(currency).toBe('CAD')
    expect(usdc).toBeCloseTo(expected, 2)
  })

  test('a location fix decides the currency even when the phone looks American', () => {
    const { currency, usdc } = tagToUsdc('$49.99', { locale: 'en-US', timeZone: 'Etc/UTC' }, 'NZD')
    expect(currency).toBe('NZD')
    expect(usdc).toBeCloseTo(29.06, 2)
  })

  test('in the United States a "$" tag is still one USDC per dollar', () => {
    const { currency, usdc } = tagToUsdc('$9.99', { locale: 'en-US', timeZone: 'America/Chicago' })
    expect(currency).toBe('USD')
    expect(usdc).toBeCloseTo(9.99, 2)
  })

  test('a tag that names its currency is read in that currency wherever the shopper is', () => {
    const { currency, usdc } = tagToUsdc('US$9.99', sydneyPhone)
    expect(currency).toBe('USD')
    expect(usdc).toBeCloseTo(9.99, 2)
  })

  test('a missing rate gives no conversion rather than one USDC per dollar', () => {
    const price = parsePrice('$9.99', { defaultCurrency: 'AUD' })
    expect(price).not.toBeNull()
    expect(fiatToToken({ amount: 9.99, currency: 'AUD', fiatPerUsdc: { USD: 1 }, tokenUsd: 1 })).toBeNull()
  })
})
