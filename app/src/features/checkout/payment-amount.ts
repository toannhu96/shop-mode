import { fiatToToken } from '@/features/pricing/convert'

const DECIMAL = /^\d+(\.\d+)?$/

/** "12.5" with 6 decimals → 12_500_000n. Exact: amounts never pass through floating point. */
export function decimalToBaseUnits(text: string, decimals: number): bigint {
  if (!DECIMAL.test(text)) throw new Error(`Not a valid amount: "${text}"`)
  const [whole, fraction = ''] = text.split('.')
  if (fraction.length > decimals) {
    throw new Error(`Amount ${text} has more decimals than the token allows (${decimals}).`)
  }
  return BigInt(whole + fraction.padEnd(decimals, '0'))
}

/** A token amount as decimal text, rounded up to the token's precision so the shop is never underpaid. */
export function toDecimalTextRoundedUp(value: number, decimals: number): string {
  const scale = 10 ** decimals
  // toPrecision trims float noise (0.1 * 3 = 0.30000000000000004) before rounding up.
  const units = BigInt(Math.ceil(Number((value * scale).toPrecision(12))))
  const text = units.toString().padStart(decimals + 1, '0')
  const whole = text.slice(0, text.length - decimals)
  const fraction = text.slice(text.length - decimals).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

export interface PaymentAmountInput {
  /** Amount from the till's QR, as decimal text; null when the QR lets the payer choose. */
  readonly requested: string | null
  /** What the shopper scanned into the basket, in the shop's currency. */
  readonly basket: { readonly amount: number; readonly currency: string } | null
  readonly decimals: number
  /** CoinGecko: how much of each fiat currency one USDC is worth. */
  readonly fiatPerUsdc: Readonly<Record<string, number>> | null
  /** CoinGecko: USD price of the token being paid. */
  readonly tokenUsd: number | null
}

export interface PaymentAmount {
  readonly amount: string
  /** Where the amount came from: the till's QR, or the basket converted at live prices. */
  readonly source: 'till' | 'basket'
}

const isPositiveDecimal = (text: string) => DECIMAL.test(text) && /[1-9]/.test(text)

/** Decide what to pay: the till's amount if it set one, otherwise the basket total in the till's token. */
export function resolvePaymentAmount(input: PaymentAmountInput): PaymentAmount | null {
  const { requested, basket, decimals, fiatPerUsdc, tokenUsd } = input
  if (requested !== null) return isPositiveDecimal(requested) ? { amount: requested, source: 'till' } : null
  if (!basket || !fiatPerUsdc || tokenUsd === null) return null

  const converted = fiatToToken({ amount: basket.amount, currency: basket.currency, fiatPerUsdc, tokenUsd })
  if (converted === null || converted <= 0) return null
  return { amount: toDecimalTextRoundedUp(converted, decimals), source: 'basket' }
}
