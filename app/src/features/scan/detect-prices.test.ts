import { describe, expect, test } from 'vitest'

import { type Detection, type TextFrame, detectPrices, trackDetections } from './detect-prices'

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

describe('trackDetections', () => {
  const at = (x: number, y: number, amount = 4.99, id = 'new'): Detection => ({
    id,
    box: { x, y, width: 100, height: 20 },
    price: {
      amount,
      currency: 'USD',
      raw: `$${amount}`,
      index: 0,
      hasExplicitCurrency: true,
      hasGrouping: false,
      confidence: 0.9,
    },
  })

  test('keeps a chip id while its tag drifts with the hand', () => {
    const [tracked] = trackDetections([at(50, 200, 4.99, 'kept')], [at(63, 188)])

    expect(tracked.id).toBe('kept')
  })

  test('treats a tag that jumped far away as a new chip', () => {
    const [tracked] = trackDetections([at(50, 200, 4.99, 'kept')], [at(50, 420)])

    expect(tracked.id).toBe('new')
  })

  test('does not hand an old id to a different price', () => {
    const [tracked] = trackDetections([at(50, 200, 4.99, 'kept')], [at(52, 201, 5.99)])

    expect(tracked.id).toBe('new')
  })

  test('gives one old id to only one of two matching tags', () => {
    const tracked = trackDetections([at(50, 200, 4.99, 'kept')], [at(52, 201, 4.99, 'a'), at(58, 206, 4.99, 'b')])

    expect(tracked.map((detection) => detection.id)).toEqual(['kept', 'b'])
  })

  test('never lets a new chip reuse an id that an older chip kept', () => {
    const tracked = trackDetections([at(50, 200, 4.99, 'same')], [at(52, 201, 4.99, 'x'), at(50, 420, 4.99, 'same')])

    expect(new Set(tracked.map((detection) => detection.id)).size).toBe(2)
  })

  test('returns the previous list itself when nothing moved, so the screen need not redraw', () => {
    const previous = [at(50, 200, 4.99, 'kept')]

    expect(trackDetections(previous, [at(50.4, 200.3)])).toBe(previous)
  })

  test('does not change the lists it is given', () => {
    const previous = Object.freeze([Object.freeze(at(50, 200, 4.99, 'kept'))])
    const next = Object.freeze([Object.freeze(at(60, 210))])

    expect(() => trackDetections(previous, next)).not.toThrow()
  })
})
