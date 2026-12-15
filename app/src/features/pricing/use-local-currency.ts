import { useStore } from '@nanostores/react'
import * as Location from 'expo-location'
import { useEffect } from 'react'
import { createMMKV } from 'react-native-mmkv'

import { APP_STORAGE_ID } from '@/features/cluster/data-access/create-cluster-props'
import { createMmkvCache } from '@/features/cluster/data-access/mmkv-cache'

import { createCurrencyStore } from './currency-store'
import { currencyForCountry, guessCurrencyFromDevice, readDeviceHints } from './guess-currency'

const FALLBACK_CURRENCY = 'USD'
const CURRENCY_STORAGE_KEY = 'pricing:currency'

/** Shared by the scan screen and checkout, so both always price in the same currency. */
const store = createCurrencyStore({
  cache: createMmkvCache<unknown>({
    storage: createMMKV({ id: APP_STORAGE_ID }),
    storageKey: CURRENCY_STORAGE_KEY,
  }),
  initialCurrency: guessCurrencyFromDevice(readDeviceHints()) ?? FALLBACK_CURRENCY,
})

async function detectCurrency(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync()
  if (!permission.granted) return null

  // A new or freshly restarted phone has no last known position, so ask for one.
  const position =
    (await Location.getLastKnownPositionAsync()) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }))

  const [place] = await Location.reverseGeocodeAsync(position.coords)
  return currencyForCountry(place?.isoCountryCode)
}

/**
 * The currency of wherever the shopper is standing. Starts from the phone's time zone and region,
 * so it is right even with no location fix, and is corrected by location when that is available.
 * A currency the shopper picked by hand wins over both.
 */
export function useLocalCurrency() {
  const currency = useStore(store.$currency)
  const chosenCurrency = useStore(store.$chosen)

  useEffect(() => {
    let isCancelled = false
    detectCurrency()
      .then((detected) => {
        if (!isCancelled && detected) store.setDetected(detected)
      })
      .catch((error: unknown) => console.warn('[currency] location lookup failed', error))
    return () => {
      isCancelled = true
    }
  }, [])

  return { chosenCurrency, chooseCurrency: store.choose, currency }
}
