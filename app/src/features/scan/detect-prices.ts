import { getCurrencySpec } from '@/features/pricing/currencies'
import { type ParsedPrice, parsePrice } from '@/features/pricing/parse-price'

import { type Size, type ViewBox, mapFrameToView } from './map-frame'
import { type TagLine, isOvershadowedBy, isPriceHead, joinSplitPrices, looksNumeric } from './shelf-tags'

export interface TextLine {
  readonly text: string
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** One live camera frame as read on the device: upright picture size and the text lines in it. */
export interface TextFrame {
  readonly width: number
  readonly height: number
  readonly lines: readonly TextLine[]
}

export interface Detection {
  /** Unique within a frame. `trackDetections` carries it across frames so a chip stays the same chip. */
  readonly id: string
  readonly price: ParsedPrice
  readonly box: ViewBox
}

export interface DetectOptions {
  readonly defaultCurrency: string
  readonly viewSize: Size
}

const MIN_CONFIDENCE = 0.4
const ID_GRID = 24
/** How far a tag may move between two frames (~110 ms apart) and still be the same tag. */
const MAX_DRIFT = 72
/** Movement smaller than this is hand tremor; redrawing for it only makes chips shimmer. */
const STILL_TOLERANCE = 1.5

const baseId = (box: ViewBox, price: ParsedPrice): string =>
  `${Math.round(box.x / ID_GRID)}:${Math.round(box.y / ID_GRID)}:${price.currency}:${price.amount}`

/** Returns `id`, or `id` with a suffix, so that it is not in `taken`. */
function uniqueId(id: string, taken: ReadonlySet<string>): string {
  let candidate = id
  for (let suffix = 2; taken.has(candidate); suffix += 1) candidate = `${id}#${suffix}`
  return candidate
}

interface Candidate {
  readonly line: TagLine
  readonly price: ParsedPrice
}

/** A shop prints all its tags one way, so once this many grouped prices are in view, bare digits are not prices. */
const MIN_GROUPED_FOR_HOUSE_STYLE = 2

function followsHouseStyle(price: ParsedPrice, candidates: readonly Candidate[]): boolean {
  const groupedCount = candidates.filter((candidate) => candidate.price.hasGrouping).length
  return price.hasGrouping || price.hasExplicitCurrency || groupedCount < MIN_GROUPED_FOR_HOUSE_STYLE
}

/** The prices in one camera frame, each placed where its tag appears on the preview. */
export function detectPrices(frame: TextFrame, { defaultCurrency, viewSize }: DetectOptions): Detection[] {
  const frameSize: Size = { width: frame.width, height: frame.height }
  const lines = joinSplitPrices(frame.lines)

  const candidates = lines.flatMap((line): Candidate[] => {
    const price = parsePrice(line.text, { defaultCurrency })
    return price && price.confidence >= MIN_CONFIDENCE ? [{ line, price }] : []
  })
  // A big bare "18" whose small ".000đ" was not read, or a big price read as garbage, still marks
  // where a tag's main price is: the notes beside it must not be shown in its place.
  const hasBigLeadingDigits = getCurrencySpec(defaultCurrency).decimals === 0
  const isMainPriceMark = (line: TagLine): boolean => isPriceHead(line) || looksNumeric(line)
  const mainPrices = [
    ...candidates.map(({ line }) => line),
    ...(hasBigLeadingDigits ? lines.filter(isMainPriceMark) : []),
  ]

  const taken = new Set<string>()
  return candidates.flatMap(({ line, price }) => {
    const box = mapFrameToView(line, frameSize, viewSize)
    const isSideNote = mainPrices.some((other) => other !== line && isOvershadowedBy(line, other))
    if (!box || isSideNote || !followsHouseStyle(price, candidates)) return []
    const id = uniqueId(baseId(box, price), taken)
    taken.add(id)
    return [{ id, price, box }]
  })
}

const distance = (a: ViewBox, b: ViewBox): number => Math.hypot(a.x - b.x, a.y - b.y)

const isSamePrice = (a: ParsedPrice, b: ParsedPrice): boolean => a.amount === b.amount && a.currency === b.currency

const isStill = (a: ViewBox, b: ViewBox): boolean =>
  Math.abs(a.x - b.x) <= STILL_TOLERANCE &&
  Math.abs(a.y - b.y) <= STILL_TOLERANCE &&
  Math.abs(a.width - b.width) <= STILL_TOLERANCE &&
  Math.abs(a.height - b.height) <= STILL_TOLERANCE

/** The nearest earlier chip showing the same price that nothing else has claimed yet. */
function findEarlier(
  detection: Detection,
  previous: readonly Detection[],
  claimed: ReadonlySet<string>,
): Detection | null {
  const candidates = previous
    .filter((earlier) => !claimed.has(earlier.id) && isSamePrice(earlier.price, detection.price))
    .map((earlier) => ({ earlier, gap: distance(earlier.box, detection.box) }))
    .filter(({ gap }) => gap <= MAX_DRIFT)
    .sort((a, b) => a.gap - b.gap)
  return candidates[0]?.earlier ?? null
}

/**
 * Follows tags from one frame to the next: a tag that only drifted keeps its id, so its chip moves
 * instead of being replaced. Returns `previous` itself when nothing visibly changed.
 */
export function trackDetections(previous: readonly Detection[], next: readonly Detection[]): readonly Detection[] {
  const claimed = new Set<string>()
  const matches = next.map((detection) => {
    const earlier = findEarlier(detection, previous, claimed)
    if (earlier) claimed.add(earlier.id)
    return { detection, earlier }
  })

  const used = new Set(claimed)
  const tracked = matches.map(({ detection, earlier }) => {
    if (earlier) return { ...detection, id: earlier.id }
    const id = uniqueId(detection.id, used)
    used.add(id)
    return { ...detection, id }
  })

  const isUnchanged =
    tracked.length === previous.length &&
    tracked.every((detection, index) => {
      const earlier = previous[index]
      return earlier !== undefined && earlier.id === detection.id && isStill(earlier.box, detection.box)
    })
  return isUnchanged ? previous : tracked
}
