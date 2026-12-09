export interface CurrencySpec {
  /** ISO 4217 code, also the CoinGecko `vs_currency` once lower-cased. */
  readonly code: string
  /** Minor-unit digits printed on price tags. */
  readonly decimals: 0 | 2
  /** Text that unambiguously marks this currency on a tag. Case-sensitive. */
  readonly markers: readonly string[]
  /** Smallest plausible shelf price, used only when the tag has no marker. */
  readonly minUnmarkedAmount: number
}

const DEFAULT_DECIMALS = 2
const DEFAULT_MIN_UNMARKED = 0.01

export const CURRENCIES: readonly CurrencySpec[] = [
  { code: 'VND', decimals: 0, markers: ['₫', 'đ', 'Đ', 'VND', 'vnd', 'VNĐ', 'vnđ'], minUnmarkedAmount: 500 },
  { code: 'USD', decimals: 2, markers: ['US$', 'USD'], minUnmarkedAmount: 0.01 },
  { code: 'EUR', decimals: 2, markers: ['€', 'EUR'], minUnmarkedAmount: 0.01 },
  { code: 'GBP', decimals: 2, markers: ['£', 'GBP'], minUnmarkedAmount: 0.01 },
  { code: 'JPY', decimals: 0, markers: ['円', 'JPY'], minUnmarkedAmount: 10 },
  { code: 'CNY', decimals: 2, markers: ['元', 'CNY', 'RMB'], minUnmarkedAmount: 0.01 },
  { code: 'KRW', decimals: 0, markers: ['₩', '원', 'KRW'], minUnmarkedAmount: 100 },
  { code: 'IDR', decimals: 0, markers: ['Rp.', 'Rp', 'IDR'], minUnmarkedAmount: 100 },
  { code: 'THB', decimals: 2, markers: ['฿', 'THB', 'บาท'], minUnmarkedAmount: 0.01 },
  { code: 'INR', decimals: 2, markers: ['₹', 'Rs.', 'Rs', 'INR'], minUnmarkedAmount: 0.01 },
  { code: 'MYR', decimals: 2, markers: ['RM', 'MYR'], minUnmarkedAmount: 0.01 },
  { code: 'PHP', decimals: 2, markers: ['₱', 'PHP'], minUnmarkedAmount: 0.01 },
  { code: 'SGD', decimals: 2, markers: ['S$', 'SGD'], minUnmarkedAmount: 0.01 },
  { code: 'AUD', decimals: 2, markers: ['A$', 'AU$', 'AUD'], minUnmarkedAmount: 0.01 },
  { code: 'CAD', decimals: 2, markers: ['C$', 'CA$', 'CAD'], minUnmarkedAmount: 0.01 },
  { code: 'HKD', decimals: 2, markers: ['HK$', 'HKD'], minUnmarkedAmount: 0.01 },
  { code: 'NZD', decimals: 2, markers: ['NZ$', 'NZD'], minUnmarkedAmount: 0.01 },
  { code: 'BRL', decimals: 2, markers: ['R$', 'BRL'], minUnmarkedAmount: 0.01 },
  { code: 'MXN', decimals: 2, markers: ['MX$', 'MXN'], minUnmarkedAmount: 0.01 },
  { code: 'TRY', decimals: 2, markers: ['₺', 'TRY', 'TL'], minUnmarkedAmount: 0.01 },
  { code: 'NGN', decimals: 2, markers: ['₦', 'NGN'], minUnmarkedAmount: 0.01 },
  { code: 'CHF', decimals: 2, markers: ['CHF'], minUnmarkedAmount: 0.01 },
  { code: 'PLN', decimals: 2, markers: ['zł', 'PLN'], minUnmarkedAmount: 0.01 },
]

/** Symbols shared by several currencies; resolved from where the shopper is. */
export const AMBIGUOUS_MARKERS: Readonly<Record<string, { fallback: string; localCodes: readonly string[] }>> = {
  $: { fallback: 'USD', localCodes: ['USD', 'SGD', 'AUD', 'CAD', 'HKD', 'NZD', 'MXN'] },
  '¥': { fallback: 'JPY', localCodes: ['JPY', 'CNY'] },
}

const BY_CODE = new Map(CURRENCIES.map((spec) => [spec.code, spec]))

const BY_MARKER = new Map(CURRENCIES.flatMap((spec) => spec.markers.map((marker) => [marker, spec.code] as const)))

/** Every marker the parser should look for, longest first so `US$` wins over `$`. */
export const ALL_MARKERS: readonly string[] = [...BY_MARKER.keys(), ...Object.keys(AMBIGUOUS_MARKERS)].sort(
  (a, b) => b.length - a.length,
)

export function getCurrencySpec(code: string): CurrencySpec {
  return BY_CODE.get(code) ?? { code, decimals: DEFAULT_DECIMALS, markers: [], minUnmarkedAmount: DEFAULT_MIN_UNMARKED }
}

export function resolveMarker(marker: string, defaultCurrency: string): string {
  const ambiguous = AMBIGUOUS_MARKERS[marker]
  if (ambiguous) {
    return ambiguous.localCodes.includes(defaultCurrency) ? defaultCurrency : ambiguous.fallback
  }
  return BY_MARKER.get(marker) ?? defaultCurrency
}
