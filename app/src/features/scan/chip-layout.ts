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
 * readable. Chips are placed top to bottom, then left to right, so the result is stable.
 */
export function layoutChips(
  items: readonly { readonly id: string; readonly box: ViewBox }[],
  { viewWidth, chipWidth, chipHeight, gap, edgeMargin }: ChipLayoutOptions,
): ReadonlyMap<string, ChipSpot> {
  const maxLeft = Math.max(edgeMargin, viewWidth - chipWidth - edgeMargin)
  const wanted = items
    .map(({ id, box }) => ({
      id,
      left: Math.min(Math.max(box.x, edgeMargin), maxLeft),
      top: box.y + box.height + gap,
    }))
    .sort((a, b) => a.top - b.top || a.left - b.left || a.id.localeCompare(b.id))

  const placed: Rect[] = []
  const spots = new Map<string, ChipSpot>()
  for (const { id, left, top: wantedTop } of wanted) {
    let top = wantedTop
    let rect: Rect = { left, top, right: left + chipWidth, bottom: top + chipHeight }
    // Each move only goes down, past a chip already placed, so this ends.
    for (let blocker = placed.find((other) => overlaps(rect, other, gap)); blocker; ) {
      top = blocker.bottom + gap
      rect = { left, top, right: left + chipWidth, bottom: top + chipHeight }
      blocker = placed.find((other) => overlaps(rect, other, gap))
    }
    placed.push(rect)
    spots.set(id, { left, top })
  }
  return spots
}
