import { atom, computed } from 'nanostores'

import type { SyncCache } from '@/features/cluster/data-access/sync-cache'

import { CURRENCIES } from './currencies'

interface CurrencyStoreContext {
  readonly cache: SyncCache<unknown>
  /** Used until a location is known or the shopper picks a currency. */
  readonly initialCurrency: string
}

const isSupported = (value: unknown): value is string => CURRENCIES.some(({ code }) => code === value)

/** The shop's currency: what the shopper picked, or else where the phone seems to be. */
export function createCurrencyStore({ cache, initialCurrency }: CurrencyStoreContext) {
  const saved = cache.get()
  const $chosen = atom<string | null>(isSupported(saved) ? saved : null)
  const $detected = atom(initialCurrency)
  const $currency = computed([$chosen, $detected], (chosen, detected) => chosen ?? detected)

  /** Pass null to go back to following the phone's location. */
  function choose(currency: string | null) {
    if (currency === null) cache.clear()
    else cache.set(currency)
    $chosen.set(currency)
  }

  return { $chosen, $currency, choose, setDetected: (currency: string) => $detected.set(currency) }
}
