import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

const FALLBACK_CURRENCY = 'USD'

const CURRENCY_BY_COUNTRY: Readonly<Record<string, string>> = {
  AU: 'AUD', BR: 'BRL', CA: 'CAD', CH: 'CHF', CN: 'CNY', GB: 'GBP', HK: 'HKD', ID: 'IDR', IN: 'INR',
  JP: 'JPY', KR: 'KRW', MX: 'MXN', MY: 'MYR', NG: 'NGN', NZ: 'NZD', PH: 'PHP', PL: 'PLN', SG: 'SGD',
  TH: 'THB', TR: 'TRY', US: 'USD', VN: 'VND',
  AT: 'EUR', BE: 'EUR', DE: 'EUR', ES: 'EUR', FI: 'EUR', FR: 'EUR', GR: 'EUR', IE: 'EUR', IT: 'EUR',
  NL: 'EUR', PT: 'EUR',
}

async function detectCurrency(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync()
  if (!permission.granted) return null

  const position = await Location.getLastKnownPositionAsync()
  if (!position) return null

  const [place] = await Location.reverseGeocodeAsync(position.coords)
  return CURRENCY_BY_COUNTRY[place?.isoCountryCode ?? ''] ?? null
}

/** The currency of wherever the shopper is standing; USD until (or unless) location says otherwise. */
export function useLocalCurrency() {
  const [currency, setCurrency] = useState(FALLBACK_CURRENCY)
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
