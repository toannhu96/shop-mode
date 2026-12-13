import { describe, expect, test } from 'vitest'

import { type TextFrame, detectPrices } from './detect-prices'

const VIEW = { width: 360, height: 480 }
const line = (text: string, left = 100, top = 200) => ({ text, left, top, width: 200, height: 40 })
const frame = (...lines: TextFrame['lines']): TextFrame => ({ width: 720, height: 960, lines })

describe('detectPrices', () => {
  test('returns a chip for each line that holds a price', () => {
    const detections = detectPrices(frame(line('Fresh milk 1L'), line('$4.99', 100, 400)), {
      defaultCurrency: 'USD',
      viewSize: VIEW,
    })

    expect(detections.map((detection) => detection.price.amount)).toEqual([4.99])
  })

  test('places the chip on the preview where the tag is', () => {
    const [detection] = detectPrices(frame(line('$4.99', 100, 400)), { defaultCurrency: 'USD', viewSize: VIEW })

    expect(detection.box).toEqual({ x: 50, y: 200, width: 100, height: 20 })
  })

  test('reads unmarked prices in the local currency', () => {
    const [detection] = detectPrices(frame(line('25.000')), { defaultCurrency: 'VND', viewSize: VIEW })

    expect(detection.price).toMatchObject({ amount: 25000, currency: 'VND' })
  })

  test('gives two identical tags that sit almost on top of each other different ids', () => {
    const detections = detectPrices(frame(line('$4.99', 100, 100), line('$4.99', 102, 102)), {
      defaultCurrency: 'USD',
      viewSize: VIEW,
    })

    expect(new Set(detections.map((detection) => detection.id)).size).toBe(2)
  })

  test('gives two tags with the same price different ids', () => {
    const detections = detectPrices(frame(line('$4.99', 100, 100), line('$4.99', 100, 700)), {
      defaultCurrency: 'USD',
      viewSize: VIEW,
    })

    expect(new Set(detections.map((detection) => detection.id)).size).toBe(2)
  })

  test('returns nothing for an empty frame or a preview that has no size yet', () => {
    expect(detectPrices(frame(), { defaultCurrency: 'USD', viewSize: VIEW })).toEqual([])
    expect(detectPrices(frame(line('$4.99')), { defaultCurrency: 'USD', viewSize: { width: 0, height: 0 } })).toEqual(
      [],
    )
  })
})
