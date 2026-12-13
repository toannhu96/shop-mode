import type { ParsedPrice } from '@/features/pricing/parse-price'

import type { Detection } from './detect-prices'
import type { ViewBox } from './map-frame'

/** One price this tag has been read as, and how much recent evidence there is for it. */
interface Reading {
  readonly price: ParsedPrice
  readonly weight: number
}

/** A price tag followed across camera frames. Its chip shows the price it was read as most often. */
export interface TrackedTag extends Detection {
  readonly readings: readonly Reading[]
  /** Frames in which this tag was read; a chip appears from the second one. */
  readonly sightings: number
  /** Consecutive frames in which this tag was not read. */
  readonly missedFrames: number
}

/** How far a tag may move between two frames (~110 ms apart) and still be the same tag. */
const MAX_DRIFT = 72
/** Each frame, older readings count for this much less, so a tag that really changed wins in a few frames. */
const READING_DECAY = 0.8
/** A tag can go unread this many frames in a row (about 0.7 s) before its chip goes. */
const MAX_MISSED_FRAMES = 6
/** A one-frame misread at a new spot is never shown. */
const MIN_SIGHTINGS = 2
/** How far a chip moves toward where its tag was just seen; the rest is hand tremor. */
const SMOOTHING = 0.35
/** Movement smaller than this is not worth a redraw. */
const STILL_TOLERANCE = 1.5

const distance = (a: ViewBox, b: ViewBox): number => Math.hypot(a.x - b.x, a.y - b.y)

const isSamePrice = (a: ParsedPrice, b: ParsedPrice): boolean => a.amount === b.amount && a.currency === b.currency

const isStill = (a: ViewBox, b: ViewBox): boolean =>
  Math.abs(a.x - b.x) <= STILL_TOLERANCE &&
  Math.abs(a.y - b.y) <= STILL_TOLERANCE &&
  Math.abs(a.width - b.width) <= STILL_TOLERANCE &&
  Math.abs(a.height - b.height) <= STILL_TOLERANCE

const lerp = (from: number, to: number): number => from + (to - from) * SMOOTHING

const smooth = (from: ViewBox, to: ViewBox): ViewBox => ({
  x: lerp(from.x, to.x),
  y: lerp(from.y, to.y),
  width: lerp(from.width, to.width),
  height: lerp(from.height, to.height),
})

/** Ages every reading and counts this frame's one. */
function addReading(readings: readonly Reading[], price: ParsedPrice): readonly Reading[] {
  const aged = readings.map((reading) => ({ ...reading, weight: reading.weight * READING_DECAY }))
  const isKnown = aged.some((reading) => isSamePrice(reading.price, price))
  return isKnown
    ? aged.map((reading) => (isSamePrice(reading.price, price) ? { price, weight: reading.weight + 1 } : reading))
    : [...aged, { price, weight: 1 }]
}

/** The reading with the most evidence; the earlier one wins a tie, so the chip does not flip. */
const strongest = (readings: readonly Reading[], fallback: ParsedPrice): ParsedPrice =>
  readings.reduce<Reading | null>((best, reading) => (!best || reading.weight > best.weight ? reading : best), null)
    ?.price ?? fallback

/** The nearest unclaimed tag within reach that `accepts` this detection. */
function nearest(
  detection: Detection,
  tags: readonly TrackedTag[],
  claimed: ReadonlySet<string>,
  accepts: (tag: TrackedTag) => boolean,
): TrackedTag | null {
  const candidates = tags
    .filter((tag) => !claimed.has(tag.id) && accepts(tag))
    .map((tag) => ({ tag, gap: distance(tag.box, detection.box) }))
    .filter(({ gap }) => gap <= MAX_DRIFT)
    .sort((a, b) => a.gap - b.gap)
  return candidates[0]?.tag ?? null
}

/**
 * Pairs this frame's detections with known tags. Same-price matches go first, so two neighbouring
 * tags keep their own chips; whatever is left is a misread of the nearest tag, not a new one.
 */
function pair(previous: readonly TrackedTag[], next: readonly Detection[]): ReadonlyMap<Detection, TrackedTag> {
  const claimed = new Set<string>()
  const pairs = new Map<Detection, TrackedTag>()
  const byPrice = (detection: Detection) => (tag: TrackedTag) =>
    tag.readings.some((reading) => isSamePrice(reading.price, detection.price))
  for (const accepts of [byPrice, () => () => true]) {
    for (const detection of next) {
      if (pairs.has(detection)) continue
      const tag = nearest(detection, previous, claimed, accepts(detection))
      if (tag) {
        claimed.add(tag.id)
        pairs.set(detection, tag)
      }
    }
  }
  return pairs
}

function uniqueId(id: string, taken: ReadonlySet<string>): string {
  let candidate = id
  for (let suffix = 2; taken.has(candidate); suffix += 1) candidate = `${id}#${suffix}`
  return candidate
}

/**
 * Follows tags from one frame to the next. A tag keeps its chip (same id) while it drifts or is
 * misread now and then, shows the price it is read as most often, and survives a few unread frames.
 */
export function trackTags(previous: readonly TrackedTag[], next: readonly Detection[]): readonly TrackedTag[] {
  const pairs = pair(previous, next)
  const seenTags = new Map([...pairs].map(([detection, tag]) => [tag.id, detection]))

  const carried = previous.flatMap((tag): TrackedTag[] => {
    const detection = seenTags.get(tag.id)
    if (!detection) {
      return tag.missedFrames < MAX_MISSED_FRAMES ? [{ ...tag, missedFrames: tag.missedFrames + 1 }] : []
    }
    const readings = addReading(tag.readings, detection.price)
    return [
      {
        ...tag,
        box: smooth(tag.box, detection.box),
        price: strongest(readings, detection.price),
        readings,
        sightings: tag.sightings + 1,
        missedFrames: 0,
      },
    ]
  })

  const taken = new Set(carried.map((tag) => tag.id))
  const added = next
    .filter((detection) => !pairs.has(detection))
    .map((detection): TrackedTag => {
      const id = uniqueId(detection.id, taken)
      taken.add(id)
      return { ...detection, id, readings: [{ price: detection.price, weight: 1 }], sightings: 1, missedFrames: 0 }
    })

  return [...carried, ...added]
}

/** The chips to draw: tags seen often enough to trust. */
export const visibleChips = (tags: readonly TrackedTag[]): readonly Detection[] =>
  tags.filter((tag) => tag.sightings >= MIN_SIGHTINGS).map(({ id, price, box }) => ({ id, price, box }))

/** Whether two chip lists look the same on screen, so the screen need not redraw. */
export const isSameView = (a: readonly Detection[], b: readonly Detection[]): boolean =>
  a.length === b.length &&
  a.every((chip, index) => {
    const other = b[index]
    return (
      other !== undefined &&
      other.id === chip.id &&
      isSamePrice(other.price, chip.price) &&
      isStill(other.box, chip.box)
    )
  })
