import { describe, expect, test } from 'vitest'

import type { SyncCache } from '@/features/cluster/data-access/sync-cache'

import { fiatToToken } from './convert'
import { createCurrencyStore } from './currency-store'
import { parsePrice } from './parse-price'

function memoryCache(initial?: unknown): SyncCache<unknown> {
  let value = initial
  return {
    clear: () => {
      value = undefined
    },
    get: () => value,
    set: (next) => {
      value = next
    },
  }
}

describe('createCurrencyStore', () => {
  test('starts from the guess and follows the detected location', () => {
    const store = createCurrencyStore({ cache: memoryCache(), initialCurrency: 'USD' })
    expect(store.$currency.get()).toBe('USD')

    store.setDetected('AUD')

    expect(store.$currency.get()).toBe('AUD')
  })

  test('a currency picked by hand wins over the location', () => {
    const store = createCurrencyStore({ cache: memoryCache(), initialCurrency: 'USD' })

    store.choose('CAD')
    store.setDetected('AUD')

    expect(store.$currency.get()).toBe('CAD')
  })

  test('remembers the choice after a restart', () => {
    const cache = memoryCache()
    createCurrencyStore({ cache, initialCurrency: 'USD' }).choose('AUD')

    expect(createCurrencyStore({ cache, initialCurrency: 'USD' }).$currency.get()).toBe('AUD')
  })

  test('going back to automatic forgets the choice', () => {
    const cache = memoryCache()
    const store = createCurrencyStore({ cache, initialCurrency: 'USD' })
    store.choose('AUD')
    store.setDetected('NZD')

    store.choose(null)

    expect(store.$currency.get()).toBe('NZD')
    expect(cache.get()).toBeUndefined()
  })

  test.each([['XXX'], [42], [{ code: 'AUD' }]])('ignores an unusable saved value %j', (saved) => {
    const store = createCurrencyStore({ cache: memoryCache(saved), initialCurrency: 'USD' })

    expect(store.$currency.get()).toBe('USD')
  })

  test.each([
    ['$9.99', 6.44],
    ['$49.99', 32.24],
  ])('converts %s at the local dollar rate, not one to one', (tag, usdc) => {
    const store = createCurrencyStore({ cache: memoryCache(), initialCurrency: 'USD' })
    store.choose('AUD')

    const price = parsePrice(tag, { defaultCurrency: store.$currency.get() })
    const converted = price && fiatToToken({ ...price, fiatPerUsdc: { AUD: 1.55, USD: 0.999662 }, tokenUsd: 0.999662 })

    expect(converted).toBeCloseTo(usdc, 1)
  })
})
