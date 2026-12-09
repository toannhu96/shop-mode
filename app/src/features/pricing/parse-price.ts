import { ALL_MARKERS, getCurrencySpec, resolveMarker } from './currencies'

export interface ParsedPrice {
  readonly amount: number
  readonly currency: string
  /** The exact text that was read, for positioning the overlay. */
  readonly raw: string
  /** Start offset of `raw` in the source text. */
  readonly index: number
  readonly hasExplicitCurrency: boolean
  /** Thousands were printed with separators ("22.000"), which bare codes and weights never are. */
  readonly hasGrouping: boolean
  /** 0..1 — how sure we are this is a price and not some other number. */
  readonly confidence: number
}

export interface ParseOptions {
  /** Currency of the place the shopper is in, used when the tag has no marker. */
  readonly defaultCurrency: string
}

const CONFIDENCE_MARKED = 0.9
const CONFIDENCE_UNMARKED = 0.5
const CONFIDENCE_UNMARKED_SHORTHAND = 0.4
const THOUSAND = 1000
const GROUP_SIZE = 3
const INDIAN_GROUP_SIZE = 2
const MAX_DECIMAL_DIGITS = 2
const MAX_UNMARKED_INTEGER_DIGITS = 7
const EARLIEST_YEAR = 1900
const LATEST_YEAR = 2100
const DONG = 'VND'

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const MARKER = ALL_MARKERS.map(escapeRegExp).join('|')
// Either space-grouped thousands ("1 299,00") or digits with dot/comma separators. Never starts mid-number.
const NUMBER = String.raw`(?<!\d)(?<!\d[.,])(?:\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?(?![.,]?\d)|\d+(?:[.,]\d+)*)`
const SHORTHAND = String.raw`(?:\s?([kK])(?![\p{L}\p{N}]))?`

// A marker belongs to one number only: "marker number" is tried first, then "number [marker]".
const CANDIDATE = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(${MARKER})\s?(${NUMBER})${SHORTHAND}|(${NUMBER})${SHORTHAND}(?:\s?(${MARKER})(?![\p{L}]))?`,
  'gu',
)

const UNIT_AFTER = /^\s?(?:kg|g|gr|mg|ml|l|cl|oz|lb|lbs|pcs|pc|pk|cm|mm|m|x|%)(?![\p{L}])/iu
const DONG_LETTER_AFTER = /^[dD](?![\p{L}])/u
const LETTER = /\p{L}/u
const DIGIT = /\d/
// Zero-decimal tags print the unit in small type right after the price ("22.000đ/Gói"), and a camera
// often reads that as stray letters or digits. Grouped thousands are still unmistakably a price.
const GROUPED_THOUSANDS = /(?<![\p{L}\p{N}.,])\d{1,3}(?:[., ]\d{3})+/gu
const MORE_DIGITS_AFTER = /^\d{2}/

interface NumberShape {
  readonly value: number
  readonly decimalDigits: number
  readonly hasGrouping: boolean
}

function isValidGrouping(groups: readonly string[], allowIndian: boolean): boolean {
  const [head, ...rest] = groups
  if (head.length > 1 && head.startsWith('0')) return false
  if (rest.length === 0) return true
  if (head.length > GROUP_SIZE || head === '0') return false
  const last = rest[rest.length - 1]
  const middle = rest.slice(0, -1)
  const middleOk = middle.every(
    (group) => group.length === GROUP_SIZE || (allowIndian && group.length === INDIAN_GROUP_SIZE),
  )
  return last.length === GROUP_SIZE && middleOk
}

/** Decide which separators are thousands and which is the decimal point. */
function readNumber(text: string, allowIndian: boolean): NumberShape | null {
  const hasSpaceGrouping = text.includes(' ')
  const segments = text.replace(/ /g, '').split(/[.,]/)
  const last = segments[segments.length - 1]
  // "0.999" is a fraction (fuel, per-kg prices), never "zero thousand".
  const isZeroFraction = segments.length === 2 && segments[0] === '0'
  const isDecimalTail = segments.length > 1 && (last.length <= MAX_DECIMAL_DIGITS || isZeroFraction)
  const integerGroups = isDecimalTail ? segments.slice(0, -1) : segments

  if (!isValidGrouping(integerGroups, allowIndian)) return null

  const integerPart = integerGroups.join('')
  const value = Number(isDecimalTail ? `${integerPart}.${last}` : integerPart)
  if (!Number.isFinite(value)) return null

  return {
    value,
    decimalDigits: isDecimalTail ? last.length : 0,
    hasGrouping: integerGroups.length > 1 || hasSpaceGrouping,
  }
}

interface Surroundings {
  readonly before: string
  readonly after: string
}

function touchesOtherNumbers({ before, after }: Surroundings): boolean {
  const isDateOrTime = /^[/:]\d/.test(after) || /\d[/:]$/.test(before)
  const isDigitRun = /^\s\d/.test(after) || /\d\s$/.test(before)
  return isDateOrTime || isDigitRun
}

function looksLikeYear(shape: NumberShape): boolean {
  const isPlainInteger = !shape.hasGrouping && shape.decimalDigits === 0
  return isPlainInteger && shape.value >= EARLIEST_YEAR && shape.value <= LATEST_YEAR
}

function isPlausibleUnmarked(
  shape: NumberShape,
  hasShorthand: boolean,
  defaultCurrency: string,
  around: Surroundings,
): boolean {
  const spec = getCurrencySpec(defaultCurrency)

  if (LETTER.test(around.before.slice(-1)) || LETTER.test(around.after.slice(0, 1))) return false
  if (UNIT_AFTER.test(around.after) || touchesOtherNumbers(around)) return false
  // Barcodes and phone numbers, with or without spaces between the groups.
  if (shape.value >= 10 ** MAX_UNMARKED_INTEGER_DIGITS) return false
  if (!hasShorthand && looksLikeYear(shape)) return false

  if (spec.decimals === 0) {
    const amount = hasShorthand ? shape.value * THOUSAND : shape.value
    return amount >= spec.minUnmarkedAmount
  }
  // Two-decimal currencies: a bare integer is far more often a quantity or aisle number.
  return shape.decimalDigits === MAX_DECIMAL_DIGITS
}

function toPrice(match: RegExpExecArray, text: string, options: ParseOptions): ParsedPrice | null {
  const [raw, prefix, prefixedDigits, prefixedShorthand, bareDigits, bareShorthand, suffix] = match
  const digits = prefixedDigits ?? bareDigits
  const hasShorthand = Boolean(prefixedShorthand ?? bareShorthand)
  const around: Surroundings = {
    before: text.slice(0, match.index),
    after: text.slice(match.index + raw.length),
  }
  // OCR often reads "đ" as a plain "d"; only trust that where dong is the local currency.
  const hasDongLetter = options.defaultCurrency === DONG && DONG_LETTER_AFTER.test(around.after)
  const marker = prefix ?? suffix
  const isMarked = Boolean(marker) || hasDongLetter
  const markedCurrency = marker ? resolveMarker(marker, options.defaultCurrency) : options.defaultCurrency
  const shape = readNumber(digits, markedCurrency === 'INR')
  if (!shape || shape.value <= 0) return null
  const currency = isMisreadLocalMarker(markedCurrency, shape, options.defaultCurrency)
    ? options.defaultCurrency
    : markedCurrency
  const spec = getCurrencySpec(currency)

  if (spec.decimals === 0 && shape.decimalDigits > 0 && !hasShorthand) return null
  if (!isMarked && !isPlausibleUnmarked(shape, hasShorthand, currency, around)) return null

  const unmarkedConfidence = hasShorthand ? CONFIDENCE_UNMARKED_SHORTHAND : CONFIDENCE_UNMARKED
  return {
    amount: hasShorthand ? shape.value * THOUSAND : shape.value,
    currency,
    raw: raw.trim(),
    index: match.index,
    hasExplicitCurrency: isMarked,
    hasGrouping: shape.hasGrouping,
    confidence: isMarked ? CONFIDENCE_MARKED : unmarkedConfidence,
  }
}

/**
 * "18.600€" on a dong tag is "18.600đ" misread: whole thousands with no cents is how the local
 * zero-decimal currency is written, never how a two-decimal foreign one is.
 */
function isMisreadLocalMarker(markedCurrency: string, shape: NumberShape, defaultCurrency: string): boolean {
  if (markedCurrency === defaultCurrency) return false
  const isLocalShape = shape.hasGrouping && shape.decimalDigits === 0
  return isLocalShape && getCurrencySpec(defaultCurrency).decimals === 0 && getCurrencySpec(markedCurrency).decimals > 0
}

const overlaps = (price: ParsedPrice, start: number, end: number): boolean =>
  start < price.index + price.raw.length && price.index < end

/** Grouped prices whose unit suffix was misread, which the strict pass turned down. */
function readGroupedThousands(text: string, found: readonly ParsedPrice[], options: ParseOptions): ParsedPrice[] {
  const spec = getCurrencySpec(options.defaultCurrency)
  if (spec.decimals !== 0) return []

  return [...text.matchAll(GROUPED_THOUSANDS)].flatMap((match) => {
    const raw = match[0]
    const around: Surroundings = { before: text.slice(0, match.index), after: text.slice(match.index + raw.length) }
    if (found.some((price) => overlaps(price, match.index, match.index + raw.length))) return []
    if (MORE_DIGITS_AFTER.test(around.after) || touchesOtherNumbers(around)) return []

    const shape = readNumber(raw, false)
    const digitCount = raw.replace(/\D/g, '').length
    if (!shape || shape.decimalDigits > 0 || digitCount > MAX_UNMARKED_INTEGER_DIGITS) return []
    if (shape.value < spec.minUnmarkedAmount) return []

    const isMarked = spec.markers.some((marker) => around.after.startsWith(marker)) || /^[dD]/.test(around.after)
    return [
      {
        amount: shape.value,
        currency: spec.code,
        raw,
        index: match.index,
        hasExplicitCurrency: isMarked,
        hasGrouping: true,
        confidence: isMarked ? CONFIDENCE_MARKED : CONFIDENCE_UNMARKED,
      },
    ]
  })
}

/** Every price found in a block of recognised text, in reading order. */
export function parsePrices(text: string, options: ParseOptions): ParsedPrice[] {
  // Non-breaking and narrow spaces are thousands separators on many European tags.
  const normalised = text.replace(/[  ]/g, ' ')
  const prices: ParsedPrice[] = []
  for (const match of normalised.matchAll(CANDIDATE)) {
    if (!DIGIT.test(match[0])) continue
    const price = toPrice(match as RegExpExecArray, normalised, options)
    if (price) prices.push(price)
  }
  return [...prices, ...readGroupedThousands(normalised, prices, options)].sort((a, b) => a.index - b.index)
}

/** The single most likely price in a piece of text, or null if there is none. */
export function parsePrice(text: string, options: ParseOptions): ParsedPrice | null {
  const [best] = [...parsePrices(text, options)].sort((a, b) => b.confidence - a.confidence)
  return best ?? null
}
