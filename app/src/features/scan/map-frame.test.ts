import { describe, expect, test } from 'vitest'

import { mapFrameToView } from './map-frame'

describe('mapFrameToView', () => {
  test('scales a box when the photo and the preview share an aspect ratio', () => {
    const box = mapFrameToView(
      { left: 100, top: 200, width: 300, height: 100 },
      { width: 1000, height: 2000 },
      { width: 500, height: 1000 },
    )

    expect(box).toEqual({ x: 50, y: 100, width: 150, height: 50 })
  })

  test('accounts for the sides cropped off when a wide photo fills a tall preview', () => {
    // Photo 2000x2000 shown in 500x1000: scale 0.5, 250px cropped from each side.
    const box = mapFrameToView(
      { left: 1000, top: 1000, width: 200, height: 100 },
      { width: 2000, height: 2000 },
      { width: 500, height: 1000 },
    )

    expect(box).toEqual({ x: 250, y: 500, width: 100, height: 50 })
  })

  test('accounts for the top and bottom cropped off when a tall photo fills a wide preview', () => {
    const box = mapFrameToView(
      { left: 0, top: 1000, width: 100, height: 100 },
      { width: 1000, height: 2000 },
      { width: 1000, height: 1000 },
    )

    expect(box).toEqual({ x: 0, y: 500, width: 100, height: 100 })
  })

  test('returns null when either size is not known yet', () => {
    const frame = { left: 0, top: 0, width: 10, height: 10 }

    expect(mapFrameToView(frame, { width: 0, height: 0 }, { width: 500, height: 1000 })).toBeNull()
    expect(mapFrameToView(frame, { width: 100, height: 100 }, { width: 0, height: 0 })).toBeNull()
  })
})
