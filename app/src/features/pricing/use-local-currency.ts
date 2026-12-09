import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

import { currencyForCountry, guessCurrencyFromDevice, readDeviceHints } from './guess-currency'

const FALLBACK_CURRENCY = 'USD'

async function detectCurrency(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync()
  if (!permission.granted) return null

  const position = await Location.getLastKnownPositionAsync()
  if (!position) return null

  const [place] = await Location.reverseGeocodeAsync(position.coords)
  return currencyForCountry(place?.isoCountryCode)
}

/**
 * The currency of wherever the shopper is standing. Starts from the phone's time zone and region,
 * so it is right even with no location fix, and is corrected by location when that is available.
 */
export function useLocalCurrency() {
  const [currency, setCurrency] = useState(() => guessCurrencyFromDevice(readDeviceHints()) ?? FALLBACK_CURRENCY)
  const [isDetected, setIsDetected] = useState(false)

  useEffect(() => {
    let isCancelled = false
    detectCurrency()
      .then((detected) => {
        if (isCancelled || !detected) return
        setCurrency(detected)
        setIsDetected(true)
      })
      .catch((error: unknown) => console.warn('[currency] location lookup failed', error))
    return () => {
      isCancelled = true
    }
  }, [])

  return { currency, isDetected, setCurrency }
}
