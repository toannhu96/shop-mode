import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, test } from 'vitest'

import { type TextFrame, detectPrices } from './detect-prices'

/**
 * Text read from three real photos of a Vietnamese supermarket shelf (960x1280), misreads and all.
 * The fixtures hold the reader's raw output; the expectations are what the tags actually say.
 */
const shelf = (name: string): TextFrame =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url)), 'utf8')) as TextFrame

const amountsOn = (name: string): number[] => {
  const frame = shelf(name)
  const viewSize = { width: frame.width, height: frame.height }
  return detectPrices(frame, { defaultCurrency: 'VND', viewSize }).map((detection) => detection.price.amount)
}

describe('detectPrices on real shelf photos', () => {
  test('reads the can price whose thousands are printed small, and ignores the pack price and saving beside it', () => {
    expect(amountsOn('shelf-1')).toEqual([10_600])
  })

  test('reads every legible sweet price and skips the "2 for 30.000đ" deal line and the year on a packet', () => {
    expect(amountsOn('shelf-2').sort((a, b) => a - b)).toEqual([18_000, 18_000, 18_000, 22_000, 28_500])
  })

  test('reads grouped prices with misread suffixes and skips weights, codes and deal lines', () => {
    expect(amountsOn('shelf-3').sort((a, b) => a - b)).toEqual([22_000, 22_000, 50_000, 54_000])
  })

  test('every price is in dong, even where the đ was misread as another symbol', () => {
    const frame = shelf('shelf-1')
    const viewSize = { width: frame.width, height: frame.height }
    const currencies = detectPrices(frame, { defaultCurrency: 'VND', viewSize }).map((d) => d.price.currency)

    expect(new Set(currencies)).toEqual(new Set(['VND']))
  })
})
