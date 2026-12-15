/** Where the currency the app reads prices in came from, most trusted first. */
export type CurrencySource = 'chosen' | 'location' | 'device' | 'fallback'

export interface ResolvedCurrency {
  readonly currency: string
  readonly source: CurrencySource
}

export interface CurrencyHints {
  /** Picked by the shopper; always wins. */
  readonly chosen: string | null
  /** From the phone's location, when it could be read. */
  readonly detected: string | null
  /** From the phone's time zone and region. */
  readonly guessed: string | null
}

const FALLBACK_CURRENCY = 'USD'

/**
 * The currency of wherever the shopper is standing. Only a choice or a location fix is certain, so the
 * screen can ask the shopper to check the currency when it is a device guess or the fallback.
 */
export function resolveCurrency({ chosen, detected, guessed }: CurrencyHints): ResolvedCurrency {
  if (chosen) return { currency: chosen, source: 'chosen' }
  if (detected) return { currency: detected, source: 'location' }
  if (guessed) return { currency: guessed, source: 'device' }
  return { currency: FALLBACK_CURRENCY, source: 'fallback' }
}

/** Whether the shopper should be nudged to confirm the currency before trusting a converted price. */
export const isCurrencyUnconfirmed = (source: CurrencySource): boolean => source === 'device' || source === 'fallback'
