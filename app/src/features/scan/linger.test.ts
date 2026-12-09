import { describe, expect, test } from 'vitest'

import type { Detection, TextFrame } from './detect-prices'
import { keepTagsStillInView } from './linger'

const VIEW = { width: 400, height: 800 }
const frameOf = (lines: TextFrame['lines']): TextFrame => ({ width: 400, height: 800, lines })

const chip = (id: string, x: number, y: number): Detection => ({
  id,
  box: { x, y, width: 120, height: 40 },
  price: {
    amount: 10_600,
    currency: 'VND',
    raw: '10.600',
    index: 0,
    confidence: 0.9,
    hasExplicitCurrency: true,
    hasGrouping: true,
  },
})

describe('keepTagsStillInView', () => {
  test('keeps a chip while misread digits are still where its tag was', () => {
    const chips = [chip('a', 100, 300)]
    const frame = frameOf([{ text: 'T0.6oos.', left: 110, top: 305, width: 100, height: 38 }])

    expect(keepTagsStillInView(chips, frame, VIEW)).toBe(chips)
  })

  test('drops a chip as soon as the camera has moved off its tag', () => {
    const chips = [chip('a', 100, 300)]
    const frame = frameOf([{ text: '18.000đ', left: 20, top: 700, width: 100, height: 38 }])

    expect(keepTagsStillInView(chips, frame, VIEW)).toEqual([])
  })

  test('drops a chip when only wording, not numbers, is left where the tag was', () => {
    const chips = [chip('a', 100, 300)]
    const frame = frameOf([{ text: 'ORIGINAL TASTE', left: 110, top: 305, width: 100, height: 38 }])

    expect(keepTagsStillInView(chips, frame, VIEW)).toEqual([])
  })

  test('drops every chip when the frame has no text at all', () => {
    expect(keepTagsStillInView([chip('a', 100, 300), chip('b', 100, 500)], frameOf([]), VIEW)).toEqual([])
  })

  test('keeps only the chips whose tags are still in view', () => {
    const stays = chip('a', 100, 300)
    const frame = frameOf([
      { text: '1O.6OO', left: 110, top: 305, width: 100, height: 38 },
      { text: '7', left: 0, top: 0, width: 9, height: 9 },
    ])

    expect(keepTagsStillInView([stays, chip('b', 100, 600)], frame, VIEW)).toEqual([stays])
  })
})
