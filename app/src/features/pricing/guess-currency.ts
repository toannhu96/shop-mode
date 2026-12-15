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
 * Time zones that belong to a single country. A zone missing here falls back to the locale region,
 * which is wrong for, say, a US English phone in Australia: every "$" would be read as US dollars.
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
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Hobart': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Lindeman': 'AU',
  'Australia/Adelaide': 'AU',
  'Australia/Broken_Hill': 'AU',
  'Australia/Darwin': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Eucla': 'AU',
  'Australia/Lord_Howe': 'AU',
  'America/Toronto': 'CA',
  'America/Montreal': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Regina': 'CA',
  'America/Halifax': 'CA',
  'America/Moncton': 'CA',
  'America/Glace_Bay': 'CA',
  'America/St_Johns': 'CA',
  'America/Whitehorse': 'CA',
  'America/Yellowknife': 'CA',
  'America/Iqaluit': 'CA',
  'America/New_York': 'US',
  'America/Detroit': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Boise': 'US',
  'America/Phoenix': 'US',
  'America/Los_Angeles': 'US',
  'America/Anchorage': 'US',
  'America/Juneau': 'US',
  'America/Indiana/Indianapolis': 'US',
  'America/Indianapolis': 'US',
  'America/Kentucky/Louisville': 'US',
  'Pacific/Honolulu': 'US',
  'America/Mexico_City': 'MX',
  'America/Monterrey': 'MX',
  'America/Merida': 'MX',
  'America/Cancun': 'MX',
  'America/Chihuahua': 'MX',
  'America/Ciudad_Juarez': 'MX',
  'America/Hermosillo': 'MX',
  'America/Mazatlan': 'MX',
  'America/Tijuana': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Bahia': 'BR',
  'America/Fortaleza': 'BR',
  'America/Recife': 'BR',
  'America/Belem': 'BR',
  'America/Maceio': 'BR',
  'America/Manaus': 'BR',
  'America/Cuiaba': 'BR',
  'America/Campo_Grande': 'BR',
  'America/Porto_Velho': 'BR',
  'America/Rio_Branco': 'BR',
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
