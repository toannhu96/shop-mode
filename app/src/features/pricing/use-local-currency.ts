import { useStore } from '@nanostores/react'
import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

import { $chosenCurrency, $detectedCurrency, chooseCurrency } from './currency-store'
import { currencyForCountry, guessCurrencyFromDevice, readDeviceHints } from './guess-currency'
import { isCurrencyUnconfirmed, resolveCurrency } from './resolve-currency'

/** A fix from the last hour is still the same country. */
const LAST_FIX_MAX_AGE_MS = 60 * 60 * 1000
/** A coarse fix usually lands in a few seconds; give up rather than leave the guess unconfirmed forever. */
const FRESH_FIX_TIMEOUT_MS = 10_000

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T | null> =>
  Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))])

async function readPosition(): Promise<Location.LocationObject | null> {
  const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: LAST_FIX_MAX_AGE_MS })
  if (lastKnown) return lastKnown
  // A phone that has not used location lately has no last fix; ask for a coarse one.
  return withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), FRESH_FIX_TIMEOUT_MS)
}

async function detectCurrency(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync()
  if (!permission.granted) return null

  const position = await readPosition()
  if (!position) return null

  const [place] = await Location.reverseGeocodeAsync(position.coords)
  return currencyForCountry(place?.isoCountryCode)
}

let detection: Promise<void> | null = null

/** Looks the location up once per launch, shared by every screen that needs the currency. */
function startDetection() {
  detection ??= detectCurrency()
    .then((detected) => {
      if (detected) $detectedCurrency.set(detected)
    })
    .catch((error: unknown) => {
      console.warn('[currency] location lookup failed', error)
      detection = null
    })
}

/**
 * The currency price tags are read in. The shopper's own choice wins; otherwise the location, and
 * until that is known a guess from the phone's time zone and region. When it is only a guess, the
 * screen shows it as unconfirmed so a "$" tag is never silently read as US dollars.
 */
export function useLocalCurrency() {
  const chosen = useStore($chosenCurrency)
  const detected = useStore($detectedCurrency)
  const [guessed] = useState(() => guessCurrencyFromDevice(readDeviceHints()))

  useEffect(() => startDetection(), [])

  const { currency, source } = resolveCurrency({ chosen, detected, guessed })
  return {
    currency,
    source,
    isDetected: source === 'location',
    isUnconfirmed: isCurrencyUnconfirmed(source),
    /** The shopper's own pick, or null when the app works the currency out. */
    chosen,
    /** The currency the app would use on its own, shown as the "automatic" option. */
    automaticCurrency: resolveCurrency({ chosen: null, detected, guessed }).currency,
    chooseCurrency,
  }
}
