import { atom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'

import { getCurrencySpec } from './currencies'

const STORAGE_ID = 'app'
const CHOSEN_CURRENCY_KEY = 'shop-mode:chosen-currency'

const storage = createMMKV({ id: STORAGE_ID })

function readChosen(): string | null {
  const saved = storage.getString(CHOSEN_CURRENCY_KEY)
  // Only keep a saved code the app can still read tags in.
  return saved && getCurrencySpec(saved).markers.length > 0 ? saved : null
}

/** The currency the shopper picked by hand, kept across launches. Null means "work it out". */
export const $chosenCurrency = atom<string | null>(readChosen())

/** The currency of the shopper's location, once the phone has told us where that is. */
export const $detectedCurrency = atom<string | null>(null)

export function chooseCurrency(code: string | null) {
  if (code) storage.set(CHOSEN_CURRENCY_KEY, code)
  else storage.remove(CHOSEN_CURRENCY_KEY)
  $chosenCurrency.set(code)
}
