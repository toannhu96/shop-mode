import type { TextLine } from './detect-prices'

/** A line of tag text, with the height of its largest print. */
export interface TagLine extends TextLine {
  readonly printHeight: number
}

/** The big leading digits of a price whose thousands are printed smaller beside it: "10" + ".600đ/Lon". */
const PRICE_HEAD = /^\d{1,3}$/
const PRICE_TAIL = /^[.,]?\s?\d{3}(?!\d)/
const STARTS_WITH_SEPARATOR = /^[.,]/

/** The tail starts where the head ends, give or take this share of the head's height. */
const MAX_OVERLAP_RATIO = 0.4
const MAX_GAP_RATIO = 1
const TAIL_BELOW_RATIO = 0.25
const TAIL_MAX_HEIGHT_RATIO = 1.1

/** A price this much taller than a neighbour is the one the tag is selling at. */
const MAIN_PRICE_HEIGHT_RATIO = 1.25
/** How far apart two prices can be, in heights of the bigger one, and still share a tag. */
const SAME_TAG_GAP_RATIO = 1.5

const right = (line: TextLine): number => line.left + line.width
const bottom = (line: TextLine): number => line.top + line.height

export const isPriceHead = (line: TextLine): boolean => PRICE_HEAD.test(line.text.trim())

const DIGITS = /\d/g
const DIGITS_AND_SEPARATORS = /[\d.,]/g
const MIN_NUMERIC_DIGITS = 2
const MIN_NUMERIC_SHARE = 0.4

/**
 * True for text that is mostly a number, whether or not it parses as a price: a big price the
 * reader garbled ("T0.6oos." for "10.600đ") still shows where a tag's main price is printed.
 */
export function looksNumeric(line: TextLine): boolean {
  const text = line.text.replace(/\s/g, '')
  const digitCount = text.match(DIGITS)?.length ?? 0
  const numericCount = text.match(DIGITS_AND_SEPARATORS)?.length ?? 0
  return digitCount >= MIN_NUMERIC_DIGITS && numericCount >= text.length * MIN_NUMERIC_SHARE
}

function continuesHead(head: TextLine, tail: TextLine): boolean {
  const gap = tail.left - right(head)
  const tailMiddle = tail.top + tail.height / 2
  return (
    PRICE_TAIL.test(tail.text.trim()) &&
    tail.height <= head.height * TAIL_MAX_HEIGHT_RATIO &&
    gap >= -head.height * MAX_OVERLAP_RATIO &&
    gap <= head.height * MAX_GAP_RATIO &&
    tailMiddle >= head.top &&
    tailMiddle <= bottom(head) + head.height * TAIL_BELOW_RATIO
  )
}

function join(head: TextLine, tail: TextLine): TagLine {
  const tailText = tail.text.trim()
  const left = Math.min(head.left, tail.left)
  const top = Math.min(head.top, tail.top)
  return {
    text: `${head.text.trim()}${STARTS_WITH_SEPARATOR.test(tailText) ? '' : '.'}${tailText}`,
    left,
    top,
    width: Math.max(right(head), right(tail)) - left,
    height: Math.max(bottom(head), bottom(tail)) - top,
    printHeight: Math.max(head.height, tail.height),
  }
}

/** Each price head paired with the tail printed beside it; a tail belongs to one head only. */
function pairHeadsWithTails(lines: readonly TextLine[]): ReadonlyMap<TextLine, TextLine> {
  return lines.filter(isPriceHead).reduce((pairs, head) => {
    const taken = new Set(pairs.values())
    const tail = lines.find((line) => line !== head && !taken.has(line) && continuesHead(head, line))
    return tail ? new Map([...pairs, [head, tail]]) : pairs
  }, new Map<TextLine, TextLine>())
}

/**
 * Shelf tags print the leading digits large and the rest small, and a text reader returns those as
 * two lines. This puts them back together so "10" and ".600đ/Lon" read as one price.
 */
export function joinSplitPrices(lines: readonly TextLine[]): TagLine[] {
  const pairs = pairHeadsWithTails(lines)
  const tails = new Set(pairs.values())
  return lines
    .filter((line) => !tails.has(line))
    .map((line) => {
      const tail = pairs.get(line)
      return tail ? join(line, tail) : { ...line, printHeight: line.height }
    })
}

/**
 * True when `other` is the tag's main price and `line` only a note beside it: the pack price,
 * a "2 for" deal, the amount saved. Those are always printed smaller, right above or below.
 */
export function isOvershadowedBy(line: TagLine, other: TagLine): boolean {
  if (other.printHeight < line.printHeight * MAIN_PRICE_HEIGHT_RATIO) return false
  const sharesColumn = line.left < right(other) && other.left < right(line)
  const gap = Math.max(line.top - bottom(other), other.top - bottom(line), 0)
  return sharesColumn && gap <= other.printHeight * SAME_TAG_GAP_RATIO
}
