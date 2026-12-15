import { describe, expect, test } from 'vitest'

import { currencyForCountry, guessCurrencyFromDevice } from './guess-currency'

describe('currencyForCountry', () => {
  test('maps a supported country to its currency', () => {
    expect(currencyForCountry('VN')).toBe('VND')
    expect(currencyForCountry('DE')).toBe('EUR')
  })

  test('accepts lower-case country codes', () => {
    expect(currencyForCountry('vn')).toBe('VND')
  })

  test('returns null for unknown or missing countries', () => {
    expect(currencyForCountry('ZZ')).toBeNull()
    expect(currencyForCountry(null)).toBeNull()
    expect(currencyForCountry(undefined)).toBeNull()
  })
})

describe('guessCurrencyFromDevice', () => {
  test('uses the time zone when the phone language says another country', () => {
    // A phone set to US English, carried around a shop in Ho Chi Minh City.
    expect(guessCurrencyFromDevice({ locale: 'en-US', timeZone: 'Asia/Ho_Chi_Minh' })).toBe('VND')
  })

  test('recognises the older Saigon time zone name', () => {
    expect(guessCurrencyFromDevice({ locale: 'en-US', timeZone: 'Asia/Saigon' })).toBe('VND')
  })

  // Found in dApp Store review: a US English phone in a "$" country priced everything as US dollars.
  test.each([
    ['Australia/Sydney', 'AUD'],
    ['Australia/Perth', 'AUD'],
    ['America/Toronto', 'CAD'],
    ['America/Vancouver', 'CAD'],
    ['America/Mexico_City', 'MXN'],
    ['America/Sao_Paulo', 'BRL'],
  ])('uses the country of %s over a US English phone', (timeZone, currency) => {
    expect(guessCurrencyFromDevice({ locale: 'en-US', timeZone })).toBe(currency)
  })

  test('uses US dollars for a visitor to the United States', () => {
    expect(guessCurrencyFromDevice({ locale: 'en-AU', timeZone: 'America/Los_Angeles' })).toBe('USD')
  })

  test('falls back to the locale region when the time zone is not one it knows', () => {
    expect(guessCurrencyFromDevice({ locale: 'ja-JP', timeZone: 'Etc/UTC' })).toBe('JPY')
  })

  test('reads the region from a locale that also carries a script', () => {
    expect(guessCurrencyFromDevice({ locale: 'zh-Hans-CN', timeZone: undefined })).toBe('CNY')
  })

  test('returns null when neither hint is usable', () => {
    expect(guessCurrencyFromDevice({ locale: 'en', timeZone: 'Etc/UTC' })).toBeNull()
    expect(guessCurrencyFromDevice({ locale: undefined, timeZone: undefined })).toBeNull()
  })
})
