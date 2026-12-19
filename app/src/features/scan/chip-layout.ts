import type { ViewBox } from './map-frame'

export interface ChipSpot {
  readonly left: number
  readonly top: number
}

export interface ChipLayoutOptions {
  readonly viewWidth: number
  /** Widest a chip can be; used for every chip so none can overlap whatever its text. */
  readonly chipWidth: number
  readonly chipHeight: number
  /** Space under the price before its chip, and between chips stacked on one another. */
  readonly gap: number
  readonly edgeMargin: number
  /** The part of the preview chips may use, above the bottom panel and below the top bar. */
  readonly minTop?: number
  readonly maxBottom?: number
}

interface Rect {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

const overlaps = (a: Rect, b: Rect, gap: number): boolean =>
  a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap

/**
 * Where to draw each price's chip so that no two chips overlap. Each chip wants to sit just under
 * its price; when one tag prints several prices close together (the price, a unit price, a price
 * per pound), a chip that would cover another is moved down below it, so every value stays
 * readable. When the stack would run past the usable area, a chip goes above its price instead.
 * Chips are placed top to bottom, then left to right, so the result is stable.
 */
export function layoutChips(
  items: readonly { readonly id: string; readonly box: ViewBox }[],
  { viewWidth, chipWidth, chipHeight, gap, edgeMargin, minTop = 0, maxBottom = Infinity }: ChipLayoutOptions,
): ReadonlyMap<string, ChipSpot> {
  const maxLeft = Math.max(edgeMargin, viewWidth - chipWidth - edgeMargin)
  const wanted = items
    .map(({ id, box }) => ({
      id,
      left: Math.min(Math.max(box.x, edgeMargin), maxLeft),
      below: box.y + box.height + gap,
      above: box.y - gap - chipHeight,
    }))
    .sort((a, b) => a.below - b.below || a.left - b.left || a.id.localeCompare(b.id))

  const placed: Rect[] = []
  const rectAt = (left: number, top: number): Rect => ({
    left,
    top,
    right: left + chipWidth,
    bottom: top + chipHeight,
  })
  const blockerOf = (rect: Rect) => placed.find((other) => overlaps(rect, other, gap))

  /** Slides a chip down (or up) past the chips already placed until it touches none. */
  const slide = (left: number, start: number, direction: 1 | -1): Rect => {
    let rect = rectAt(left, start)
    // Each move goes past a chip already placed, in one direction only, so this ends.
    for (let blocker = blockerOf(rect); blocker; blocker = blockerOf(rect)) {
      rect = rectAt(left, direction === 1 ? blocker.bottom + gap : blocker.top - gap - chipHeight)
    }
    return rect
  }
  const fits = (rect: Rect) => rect.top >= minTop && rect.bottom <= maxBottom

  const spots = new Map<string, ChipSpot>()
  for (const { id, left, below, above } of wanted) {
    // Under the price if there is room, else over it; if neither fits, keep it under and on screen.
    const down = slide(left, below, 1)
    const up = fits(down) ? down : slide(left, above, -1)
    const rect = fits(up) ? up : rectAt(left, Math.max(minTop, Math.min(down.top, maxBottom - chipHeight)))
    placed.push(rect)
    spots.set(id, { left: rect.left, top: rect.top })
  }
  return spots
}
