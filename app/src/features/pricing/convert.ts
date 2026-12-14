export interface ConversionInput {
  /** Price on the tag, in `currency`. */
  readonly amount: number
  readonly currency: string
  /** How much of each fiat currency one USDC is worth (from CoinGecko). */
  readonly fiatPerUsdc: Readonly<Record<string, number>>
  /** USD price of the token the shopper wants to see. */
  readonly tokenUsd: number
}

const USD = 'USD'
const SMALL_AMOUNT_THRESHOLD = 1
const SMALL_AMOUNT_SIGNIFICANT_DIGITS = 4
const LARGE_AMOUNT_DECIMALS = 2
const MAX_DECIMALS = 12

const isPositive = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

/**
 * Convert a shelf price into an amount of a token.
 * Everything is routed through USDC because that is what a till is paid in.
 */
export function fiatToToken({ amount, currency, fiatPerUsdc, tokenUsd }: ConversionInput): number | null {
  const localPerUsdc = fiatPerUsdc[currency]
  const usdPerUsdc = fiatPerUsdc[USD]
  if (amount < 0 || !isPositive(localPerUsdc) || !isPositive(usdPerUsdc) || !isPositive(tokenUsd)) return null

  const usdcAmount = amount / localPerUsdc
  return (usdcAmount * usdPerUsdc) / tokenUsd
}

/** Two decimals for everyday amounts, four significant digits for fractions of a token. */
export function formatTokenAmount(value: number): string {
  if (value === 0) return '0'
  const roundsUpToOne = Number(value.toFixed(LARGE_AMOUNT_DECIMALS)) >= SMALL_AMOUNT_THRESHOLD
  if (value >= SMALL_AMOUNT_THRESHOLD || roundsUpToOne || value >= 0.1) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: LARGE_AMOUNT_DECIMALS,
      maximumFractionDigits: LARGE_AMOUNT_DECIMALS,
    })
  }
  return Number(value.toPrecision(SMALL_AMOUNT_SIGNIFICANT_DIGITS)).toFixed(MAX_DECIMALS).replace(/0+$/, '')
}

/** The reverse of fiatToToken: what an amount of a token is worth in a fiat currency. */
export function tokenToFiat({
  tokenAmount,
  tokenUsd,
  currency,
  fiatPerUsdc,
}: {
  readonly tokenAmount: number
  readonly tokenUsd: number
  readonly currency: string
  readonly fiatPerUsdc: Readonly<Record<string, number>>
}): number | null {
  const localPerUsdc = fiatPerUsdc[currency]
  const usdPerUsdc = fiatPerUsdc[USD]
  if (tokenAmount < 0 || !isPositive(localPerUsdc) || !isPositive(usdPerUsdc) || !isPositive(tokenUsd)) return null
  return ((tokenAmount * tokenUsd) / usdPerUsdc) * localPerUsdc
}
