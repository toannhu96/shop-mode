const CURRENCY_BY_COUNTRY: Readonly<Record<string, string>> = {
  AU: 'AUD',
  BR: 'BRL',
  CA: 'CAD',
  CH: 'CHF',
  CN: 'CNY',
  GB: 'GBP',
  HK: 'HKD',
  ID: 'IDR',
  IN: 'INR',
  JP: 'JPY',
  KR: 'KRW',
  MX: 'MXN',
  MY: 'MYR',
  NG: 'NGN',
  NZ: 'NZD',
  PH: 'PHP',
  PL: 'PLN',
  SG: 'SGD',
  TH: 'THB',
  TR: 'TRY',
  US: 'USD',
  VN: 'VND',
  AT: 'EUR',
  BE: 'EUR',
  DE: 'EUR',
  ES: 'EUR',
  FI: 'EUR',
  FR: 'EUR',
  GR: 'EUR',
  IE: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  PT: 'EUR',
}

/**
 * Time zones that belong to a single country. Zones shared by many countries, or countries with
 * many zones (US, Canada, Australia, Brazil, Mexico), are left to the locale region instead.
 */
const COUNTRY_BY_TIME_ZONE: Readonly<Record<string, string>> = {
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Manila': 'PH',
  'Asia/Singapore': 'SG',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Europe/London': 'GB',
  'Europe/Istanbul': 'TR',
  'Europe/Warsaw': 'PL',
  'Europe/Zurich': 'CH',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Vienna': 'AT',
  'Europe/Lisbon': 'PT',
  'Europe/Dublin': 'IE',
  'Europe/Helsinki': 'FI',
  'Europe/Athens': 'GR',
  'Africa/Lagos': 'NG',
  'Pacific/Auckland': 'NZ',
}

const LOCALE_REGION = /[-_]([A-Za-z]{2})(?:[-_]|$)/

export interface DeviceHints {
  readonly timeZone: string | undefined
  readonly locale: string | undefined
}

/** The currency used in a country (ISO 3166 two-letter code), or null when we do not support it. */
export function currencyForCountry(countryCode: string | null | undefined): string | null {
  if (!countryCode) return null
  return CURRENCY_BY_COUNTRY[countryCode.toUpperCase()] ?? null
}

/**
 * Best guess at the local currency without a location fix. The time zone wins over the phone's
 * language, because a traveller's phone keeps its home language but follows the local clock.
 */
export function guessCurrencyFromDevice({ timeZone, locale }: DeviceHints): string | null {
  const fromTimeZone = timeZone ? currencyForCountry(COUNTRY_BY_TIME_ZONE[timeZone]) : null
  if (fromTimeZone) return fromTimeZone

  const region = locale ? LOCALE_REGION.exec(locale)?.[1] : undefined
  return currencyForCountry(region)
}

/** Reads the hints from the running device; either may be missing on an unusual runtime. */
export function readDeviceHints(): DeviceHints {
  try {
    const { locale, timeZone } = new Intl.DateTimeFormat().resolvedOptions()
    return { locale, timeZone }
  } catch {
    return { locale: undefined, timeZone: undefined }
  }
}
