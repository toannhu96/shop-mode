import { describe, expect, test } from 'vitest'

import type { Detection } from './detect-prices'
import { type TrackedTag, isSameView, trackTags, visibleChips } from './track-tags'

const at = (x: number, y: number, amount = 10_600, id = 'new'): Detection => ({
  id,
  box: { x, y, width: 100, height: 20 },
  price: {
    amount,
    currency: 'VND',
    raw: `${amount}đ`,
    index: 0,
    hasExplicitCurrency: true,
    hasGrouping: true,
    confidence: 0.9,
  },
})

/** Feeds frames through the tracker one after another, as the camera does. */
const run = (...frames: Detection[][]): readonly TrackedTag[] =>
  frames.reduce<readonly TrackedTag[]>((tags, frame) => trackTags(tags, frame), [])

const shown = (tags: readonly TrackedTag[]) => visibleChips(tags)

describe('trackTags', () => {
  test('waits for a second sighting before showing a chip, so one-frame misreads never pop up', () => {
    expect(shown(run([at(50, 200)]))).toHaveLength(0)
    expect(shown(run([at(50, 200)], [at(52, 201)]))).toHaveLength(1)
  })

  test('keeps one chip with the most-read price while single frames misread the tag', () => {
    // The real shelf: 10,600đ read most of the time, with 500đ and 8,005đ in between.
    const tags = run(
      [at(50, 200, 10_600)],
      [at(51, 200, 10_600)],
      [at(52, 203, 500)],
      [at(50, 201, 10_600)],
      [at(49, 199, 8_005)],
      [at(51, 200, 10_600)],
    )
    const chips = shown(tags)

    expect(chips).toHaveLength(1)
    expect(chips[0]?.price.amount).toBe(10_600)
  })

  test('keeps the same chip id through misreads, so the chip is never replaced', () => {
    const before = shown(run([at(50, 200, 10_600, 'tag')], [at(51, 200, 10_600)]))
    const after = shown(run([at(50, 200, 10_600, 'tag')], [at(51, 200, 10_600)], [at(52, 203, 500)]))

    expect(after.map((chip) => chip.id)).toEqual(before.map((chip) => chip.id))
  })

  test('switches to a new price once it is read consistently', () => {
    const tags = run(
      [at(50, 200, 10_600)],
      [at(50, 200, 10_600)],
      [at(50, 200, 12_000)],
      [at(50, 200, 12_000)],
      [at(50, 200, 12_000)],
      [at(50, 200, 12_000)],
    )

    expect(shown(tags)[0]?.price.amount).toBe(12_000)
  })

  test('keeps a chip through a few frames in which its tag was not read', () => {
    const seen = [at(50, 200, 10_600), at(50, 400, 5_000)]
    const onlyOne = [at(50, 400, 5_000)]
    const tags = run(seen, seen, onlyOne, onlyOne)

    expect(shown(tags).map((chip) => chip.price.amount)).toEqual([10_600, 5_000])
  })

  test('drops a chip whose tag has not been read for a while', () => {
    const seen = [at(50, 200, 10_600), at(50, 400, 5_000)]
    const onlyOne = [at(50, 400, 5_000)]
    const tags = run(seen, seen, ...Array.from({ length: 10 }, () => onlyOne))

    expect(shown(tags).map((chip) => chip.price.amount)).toEqual([5_000])
  })

  test('smooths hand tremor instead of jumping the full distance each frame', () => {
    const tags = run([at(50, 200)], [at(50, 200)], [at(60, 200)])

    const x = shown(tags)[0]?.box.x ?? 0
    expect(x).toBeGreaterThan(50)
    expect(x).toBeLessThan(60)
  })

  test('treats a tag that jumped far away as a different tag', () => {
    const tags = run([at(50, 200, 10_600, 'kept')], [at(50, 200)], [at(50, 420)], [at(50, 420)])

    expect(new Set(shown(tags).map((chip) => chip.id)).size).toBe(2)
  })

  test('keeps two neighbouring tags apart', () => {
    const tags = run([at(50, 200, 10_600), at(50, 260, 5_000)], [at(51, 201, 10_600), at(51, 261, 5_000)])

    expect(shown(tags).map((chip) => chip.price.amount)).toEqual([10_600, 5_000])
  })

  test('never gives two chips the same id', () => {
    const tags = run([at(50, 200, 10_600, 'same'), at(50, 420, 5_000, 'same')], [at(50, 200), at(50, 420, 5_000)])

    expect(new Set(shown(tags).map((chip) => chip.id)).size).toBe(2)
  })

  test('does not change the lists it is given', () => {
    const previous = Object.freeze(run([at(50, 200)]).map((tag) => Object.freeze(tag)))
    const next = Object.freeze([Object.freeze(at(60, 210))])

    expect(() => trackTags(previous, next)).not.toThrow()
  })
})

describe('isSameView', () => {
  test('ignores sub-pixel movement, so the screen need not redraw', () => {
    const chips = shown(run([at(50, 200)], [at(50, 200)]))
    const nudged = chips.map((chip) => ({ ...chip, box: { ...chip.box, x: chip.box.x + 0.4 } }))

    expect(isSameView(chips, nudged)).toBe(true)
  })

  test('sees a changed price', () => {
    const chips = shown(run([at(50, 200)], [at(50, 200)]))
    const repriced = chips.map((chip) => ({ ...chip, price: { ...chip.price, amount: 1 } }))

    expect(isSameView(chips, repriced)).toBe(false)
  })
})
