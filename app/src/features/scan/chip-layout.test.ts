import { describe, expect, test } from 'vitest'

import { layoutChips } from './chip-layout'

const options = { viewWidth: 400, chipWidth: 220, chipHeight: 48, gap: 4, edgeMargin: 8 }
const box = (x: number, y: number, width = 60, height = 20) => ({ x, y, width, height })

type Spot = { left: number; top: number }
const intersects = (a: Spot, b: Spot) =>
  a.left < b.left + options.chipWidth &&
  b.left < a.left + options.chipWidth &&
  a.top < b.top + options.chipHeight &&
  b.top < a.top + options.chipHeight

describe('layoutChips', () => {
  test('puts a lone chip just under its price', () => {
    const spots = layoutChips([{ id: 'a', box: box(100, 300) }], options)
    expect(spots.get('a')).toEqual({ left: 100, top: 324 })
  })

  test('keeps a chip on screen near the right edge', () => {
    const spots = layoutChips([{ id: 'a', box: box(380, 300) }], options)
    expect(spots.get('a')!.left).toBe(400 - 220 - 8)
  })

  // The dApp Store review of 1.1.2: one tag with a full price, a price per pound and a net weight
  // line read as a price, all within a few pixels, drew their chips on top of each other.
  test('stacks the chips of several prices on one tag so none overlap', () => {
    const items = [
      { id: 'full', box: box(120, 300, 80, 30) },
      { id: 'per-lb', box: box(130, 310, 70, 16) },
      { id: 'net', box: box(110, 318, 50, 14) },
    ]
    const spots = [...layoutChips(items, options).values()]

    expect(spots).toHaveLength(3)
    for (let i = 0; i < spots.length; i += 1) {
      for (let j = i + 1; j < spots.length; j += 1) {
        expect(intersects(spots[i]!, spots[j]!)).toBe(false)
      }
    }
  })

  test('leaves chips that do not touch where they are', () => {
    const spots = layoutChips(
      [
        { id: 'top', box: box(20, 100) },
        { id: 'bottom', box: box(20, 400) },
      ],
      options,
    )
    expect(spots.get('top')).toEqual({ left: 20, top: 124 })
    expect(spots.get('bottom')).toEqual({ left: 20, top: 424 })
  })

  test('gives the same layout whatever order the prices were read in', () => {
    const items = [
      { id: 'a', box: box(120, 300) },
      { id: 'b', box: box(125, 305) },
    ]
    expect(layoutChips(items, options)).toEqual(layoutChips([...items].reverse(), options))
  })
  test('puts a chip above its price when the stack would run under the bottom panel', () => {
    const items = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, box: box(120, 600 + i * 4) }))
    const spots = [...layoutChips(items, { ...options, minTop: 80, maxBottom: 760 }).values()]

    for (const spot of spots) {
      expect(spot.top).toBeGreaterThanOrEqual(80)
      expect(spot.top + options.chipHeight).toBeLessThanOrEqual(760)
    }
    for (let i = 0; i < spots.length; i += 1) {
      for (let j = i + 1; j < spots.length; j += 1) {
        expect(intersects(spots[i]!, spots[j]!)).toBe(false)
      }
    }
  })

  test('keeps every chip inside the usable area even when too many prices crowd one spot', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, box: box(120, 300 + i) }))
    for (const spot of layoutChips(items, { ...options, minTop: 80, maxBottom: 560 }).values()) {
      expect(spot.top).toBeGreaterThanOrEqual(80)
      expect(spot.top + options.chipHeight).toBeLessThanOrEqual(560)
    }
  })
})
