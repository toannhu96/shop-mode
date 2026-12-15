import { describe, expect, test } from 'vitest'

import { type ParsedPrice, parsePrice } from '@/features/pricing/parse-price'

import { addToBasket, basketTotals, removeLastFromBasket, rereadBasket } from './basket'

const price = (amount: number, currency = 'VND'): ParsedPrice => ({
  amount,
  currency,
  raw: String(amount),
  index: 0,
  confidence: 0.9,
  hasExplicitCurrency: true,
  hasGrouping: true,
})

describe('basket', () => {
  test('adding returns a new basket and leaves the old one alone', () => {
    const empty: readonly ParsedPrice[] = []

    const basket = addToBasket(empty, price(10_600))

    expect(basket).toHaveLength(1)
    expect(empty).toHaveLength(0)
  })

  test('undo removes only the most recent item', () => {
    const basket = [price(10_600), price(22_000)]

    expect(removeLastFromBasket(basket).map((item) => item.amount)).toEqual([10_600])
  })

  test('undo on an empty basket returns it unchanged', () => {
    const empty: readonly ParsedPrice[] = []

    expect(removeLastFromBasket(empty)).toBe(empty)
  })

  test('totals add up prices in the same currency', () => {
    expect(basketTotals([price(10_600), price(22_000)])).toEqual([{ amount: 32_600, currency: 'VND' }])
  })

  test('totals keep different currencies apart, in the order they were first added', () => {
    const basket = [price(10_600), price(2.5, 'USD'), price(400)]

    expect(basketTotals(basket)).toEqual([
      { amount: 11_000, currency: 'VND' },
      { amount: 2.5, currency: 'USD' },
    ])
  })

  test('an empty basket has no totals', () => {
    expect(basketTotals([])).toEqual([])
  })
})

describe('rereadBasket', () => {
  const read = (text: string, defaultCurrency: string): ParsedPrice => {
    const result = parsePrice(text, { defaultCurrency })
    if (!result) throw new Error(`"${text}" is not a price`)
    return result
  }

  test('moves a bare "$" price to the newly chosen dollar', () => {
    const basket = [read('$9.99', 'USD'), read('$49.99', 'USD')]

    const totals = basketTotals(rereadBasket(basket, 'AUD'))

    expect(totals).toHaveLength(1)
    expect(totals[0].currency).toBe('AUD')
    expect(totals[0].amount).toBeCloseTo(59.98, 6)
  })

  test('leaves a price whose tag names its currency alone', () => {
    const basket = [read('US$5.00', 'USD'), read('25.000 ₫', 'USD')]

    expect(rereadBasket(basket, 'AUD').map((item) => item.currency)).toEqual(['USD', 'VND'])
  })

  test('keeps an item that makes no sense in the new currency', () => {
    const basket = [read('25.000', 'VND')]

    expect(rereadBasket(basket, 'USD')).toEqual(basket)
  })
})
