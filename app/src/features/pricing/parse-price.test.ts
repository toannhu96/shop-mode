import { describe, expect, test } from 'vitest'

import { parsePrice, parsePrices } from './parse-price'

type Case = [text: string, defaultCurrency: string, amount: number, currency: string]

const explicitCurrencyCases: Case[] = [
  // Vietnamese dong: zero decimals, dot or comma grouping, K shorthand
  ['25.000 ₫', 'USD', 25000, 'VND'],
  ['25,000đ', 'USD', 25000, 'VND'],
  ['1.250.000 VND', 'USD', 1250000, 'VND'],
  ['25K ₫', 'USD', 25000, 'VND'],
  ['12.5k đ', 'USD', 12500, 'VND'],
  ['₫ 149.000', 'USD', 149000, 'VND'],
  ['Giá: 39.900đ/kg', 'USD', 39900, 'VND'],
  // US dollar and other dollars
  ['$2.50', 'VND', 2.5, 'USD'],
  ['$ 1,299.99', 'VND', 1299.99, 'USD'],
  ['USD 12', 'VND', 12, 'USD'],
  ['S$4.20', 'USD', 4.2, 'SGD'],
  ['A$15.00', 'USD', 15, 'AUD'],
  ['HK$ 88', 'USD', 88, 'HKD'],
  ['R$ 9,90', 'USD', 9.9, 'BRL'],
  // Euro: comma decimals, symbol before or after
  ['2,99 €', 'USD', 2.99, 'EUR'],
  ['€ 1.299,00', 'USD', 1299, 'EUR'],
  ['3.49€', 'USD', 3.49, 'EUR'],
  ['EUR 0,89', 'USD', 0.89, 'EUR'],
  // Pound
  ['£1.75', 'USD', 1.75, 'GBP'],
  ['£12', 'USD', 12, 'GBP'],
  // Yen, won, rupiah: zero decimals
  ['¥1,980', 'USD', 1980, 'JPY'],
  ['298円', 'USD', 298, 'JPY'],
  ['₩12,500', 'USD', 12500, 'KRW'],
  ['Rp 25.000', 'USD', 25000, 'IDR'],
  ['Rp15.500,-', 'USD', 15500, 'IDR'],
  // Baht, rupee, ringgit, peso
  ['฿ 59', 'USD', 59, 'THB'],
  ['59.50 THB', 'USD', 59.5, 'THB'],
  ['₹ 1,49,999', 'USD', 149999, 'INR'],
  ['₹99', 'USD', 99, 'INR'],
  ['RM 12.90', 'USD', 12.9, 'MYR'],
  ['₱ 1,250.00', 'USD', 1250, 'PHP'],
  ['₺ 249,90', 'USD', 249.9, 'TRY'],
  ['₦ 4,500', 'USD', 4500, 'NGN'],
  ['CHF 4.95', 'USD', 4.95, 'CHF'],
]

const defaultCurrencyCases: Case[] = [
  // No marker on the tag: fall back to the currency of the place
  ['25.000', 'VND', 25000, 'VND'],
  ['149,000', 'VND', 149000, 'VND'],
  ['25K', 'VND', 25000, 'VND'],
  ['2.99', 'USD', 2.99, 'USD'],
  ['12,49', 'EUR', 12.49, 'EUR'],
  ['1,980', 'JPY', 1980, 'JPY'],
  // A bare "$" means the local dollar when the place uses one
  ['$4.20', 'SGD', 4.2, 'SGD'],
  ['$15', 'AUD', 15, 'AUD'],
  // A bare "¥" means yuan in China
  ['¥39.9', 'CNY', 39.9, 'CNY'],
]

describe('parsePrice', () => {
  test.each(explicitCurrencyCases)('reads %s as an explicit price', (text, def, amount, currency) => {
    const result = parsePrice(text, { defaultCurrency: def })

    expect(result).not.toBeNull()
    expect(result?.amount).toBeCloseTo(amount, 2)
    expect(result?.currency).toBe(currency)
    expect(result?.hasExplicitCurrency).toBe(true)
  })

  test.each(defaultCurrencyCases)('reads %s using the local currency %s', (text, def, amount, currency) => {
    const result = parsePrice(text, { defaultCurrency: def })

    expect(result).not.toBeNull()
    expect(result?.amount).toBeCloseTo(amount, 2)
    expect(result?.currency).toBe(currency)
  })

  test.each([
    ['8934673123457', 'VND'], // barcode
    ['500g', 'VND'], // weight
    ['1.5 kg', 'USD'],
    ['330ml', 'EUR'],
    ['12/05/2026', 'VND'], // date
    ['HSD: 05.12.2026', 'VND'], // expiry date
    ['10:30', 'USD'], // time
    ['-20%', 'VND'], // discount badge
    ['x2', 'USD'], // multipack
    ['Aisle 12', 'USD'],
    ['', 'USD'],
    ['Coca-Cola', 'USD'],
    ['0', 'VND'],
    ['12', 'VND'], // far too small to be a dong price
    ['1234567', 'USD'], // unmarked long integer on a 2-decimal currency
  ])('rejects %s as not a price', (text, def) => {
    expect(parsePrice(text, { defaultCurrency: def })).toBeNull()
  })

  test('marks unmarked numbers as lower confidence than marked ones', () => {
    const marked = parsePrice('25.000 ₫', { defaultCurrency: 'VND' })
    const unmarked = parsePrice('25.000', { defaultCurrency: 'VND' })

    expect(marked?.confidence).toBeGreaterThan(unmarked?.confidence ?? 1)
  })

  test('prefers the marked price when a line also holds a weight', () => {
    const result = parsePrice('Gạo ST25 5kg 189.000đ', { defaultCurrency: 'VND' })

    expect(result?.amount).toBe(189000)
  })

  test('falls back to USD for a bare dollar sign where the place has no dollar', () => {
    const result = parsePrice('$3.99', { defaultCurrency: 'VND' })

    expect(result?.currency).toBe('USD')
  })

  test('treats an unknown default currency as two-decimal', () => {
    const result = parsePrice('4.50', { defaultCurrency: 'XXX' })

    expect(result?.amount).toBe(4.5)
    expect(result?.currency).toBe('XXX')
  })
})

describe('parsePrice — review regressions', () => {
  test.each<Case>([
    ['Rp. 15.000', 'USD', 15000, 'IDR'],
    ['Rs.250', 'INR', 250, 'INR'],
    ['Rs. 250.00', 'USD', 250, 'INR'],
    ['$0.999', 'USD', 0.999, 'USD'],
    ['€0,999/kg', 'USD', 0.999, 'EUR'],
    ['1 299 €', 'USD', 1299, 'EUR'],
    ['1 299,00 zł', 'USD', 1299, 'PLN'],
    ['1\u202f299,50 €', 'USD', 1299.5, 'EUR'],
    ['12 500 ₫', 'USD', 12500, 'VND'],
    ['25.000d', 'VND', 25000, 'VND'],
  ])('reads %s correctly', (text, def, amount, currency) => {
    const result = parsePrice(text, { defaultCurrency: def })

    expect(result?.amount).toBeCloseTo(amount, 3)
    expect(result?.currency).toBe(currency)
  })

  test.each([
    ['$10 $12', 'USD', [10, 12]],
    ['€5 €6', 'EUR', [5, 6]],
    ['2,99 € 3,49 €', 'EUR', [2.99, 3.49]],
    ['Gạo 5kg 189.000đ', 'VND', [189000]],
  ])('keeps neighbouring prices apart in %s', (text, def, amounts) => {
    expect(parsePrices(text, { defaultCurrency: def }).map((price) => price.amount)).toEqual(amounts)
  })

  test.each([
    ['HSD 2025', 'JPY'], // a year
    ['2026', 'VND'],
    ['0901 234 567', 'VND'], // phone number
    ['0123', 'JPY'], // leading zero
    ['25.000d', 'USD'], // "d" only means dong in Vietnam
  ])('rejects %s', (text, def) => {
    expect(parsePrice(text, { defaultCurrency: def })).toBeNull()
  })
})

describe('parsePrices', () => {
  test('returns every price in a block, in reading order', () => {
    const results = parsePrices('Was $5.99 Now $3.49', { defaultCurrency: 'USD' })

    expect(results.map((r) => r.amount)).toEqual([5.99, 3.49])
  })

  test('returns an empty list when nothing looks like a price', () => {
    expect(parsePrices('Fresh milk 1L', { defaultCurrency: 'USD' })).toEqual([])
  })

  test('keeps the matched text so the overlay can be positioned', () => {
    const [result] = parsePrices('Only 25.000 ₫ today', { defaultCurrency: 'VND' })

    expect(result.raw).toBe('25.000 ₫')
  })
})

describe('parsePrice on text a camera misread', () => {
  const dong = { defaultCurrency: 'VND' }

  test.each([
    ['22.0000.', 22_000],
    ['28.500c00', 28_500],
    ['18.000vGĐ', 18_000],
    ['54.000đnà', 54_000],
    ['18 000.44', 18_000],
    ['22 000k66.', 22_000],
  ])('reads the grouped dong price in "%s" despite the garbled unit after it', (text, amount) => {
    expect(parsePrice(text, dong)).toMatchObject({ amount, currency: 'VND', hasGrouping: true })
  })

  test('treats a foreign symbol after whole grouped thousands as a misread đ', () => {
    expect(parsePrice('18.600€', dong)).toMatchObject({ amount: 18_600, currency: 'VND' })
  })

  test('still reads a real euro price where dong is local', () => {
    expect(parsePrice('€18.60', dong)).toMatchObject({ amount: 18.6, currency: 'EUR' })
  })

  test('does not read a k followed by digits as "thousand"', () => {
    expect(parsePrice('22 000k66', dong)?.amount).toBe(22_000)
  })

  test('ignores a founding year on a packet', () => {
    expect(parsePrice('since 1922', dong)).toBeNull()
  })

  test('ignores long digit runs such as barcodes', () => {
    expect(parsePrice('8 934 588 063 017', dong)).toBeNull()
  })

  test('does not loosen two-decimal currencies', () => {
    expect(parsePrice('28.500c00', { defaultCurrency: 'USD' })).toBeNull()
  })
})
