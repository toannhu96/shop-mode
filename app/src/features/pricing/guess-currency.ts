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
 * Time zones that belong to a single country. A country with many zones still owns each of them, so
 * "Australia/Sydney" is as sure a sign of Australia as "Asia/Ho_Chi_Minh" is of Vietnam. Zones shared
 * by several countries (Etc/UTC, America/Panama…) are left to the locale region instead.
 */
const COUNTRY_BY_TIME_ZONE: Readonly<Record<string, string>> = {
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Pontianak': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Manila': 'PH',
  'Asia/Singapore': 'SG',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Urumqi': 'CN',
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
  'Atlantic/Canary': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Vienna': 'AT',
  'Europe/Lisbon': 'PT',
  'Atlantic/Madeira': 'PT',
  'Atlantic/Azores': 'PT',
  'Europe/Dublin': 'IE',
  'Europe/Helsinki': 'FI',
  'Europe/Athens': 'GR',
  'Africa/Lagos': 'NG',
  'Pacific/Auckland': 'NZ',
  'Pacific/Chatham': 'NZ',
  'Antarctica/McMurdo': 'NZ',
  // United States
  'America/New_York': 'US',
  'America/Detroit': 'US',
  'America/Chicago': 'US',
  'America/Menominee': 'US',
  'America/Denver': 'US',
  'America/Boise': 'US',
  'America/Phoenix': 'US',
  'America/Los_Angeles': 'US',
  'America/Anchorage': 'US',
  'America/Juneau': 'US',
  'America/Sitka': 'US',
  'America/Metlakatla': 'US',
  'America/Yakutat': 'US',
  'America/Nome': 'US',
  'America/Adak': 'US',
  'Pacific/Honolulu': 'US',
  // Canada
  'America/Toronto': 'CA',
  'America/Montreal': 'CA',
  'America/Nipigon': 'CA',
  'America/Thunder_Bay': 'CA',
  'America/Iqaluit': 'CA',
  'America/Pangnirtung': 'CA',
  'America/Atikokan': 'CA',
  'America/Winnipeg': 'CA',
  'America/Rainy_River': 'CA',
  'America/Rankin_Inlet': 'CA',
  'America/Resolute': 'CA',
  'America/Regina': 'CA',
  'America/Swift_Current': 'CA',
  'America/Edmonton': 'CA',
  'America/Cambridge_Bay': 'CA',
  'America/Yellowknife': 'CA',
  'America/Inuvik': 'CA',
  'America/Creston': 'CA',
  'America/Dawson_Creek': 'CA',
  'America/Fort_Nelson': 'CA',
  'America/Vancouver': 'CA',
  'America/Whitehorse': 'CA',
  'America/Dawson': 'CA',
  'America/Halifax': 'CA',
  'America/Glace_Bay': 'CA',
  'America/Moncton': 'CA',
  'America/Goose_Bay': 'CA',
  'America/St_Johns': 'CA',
  'America/Blanc-Sablon': 'CA',
  // Brazil
  'America/Sao_Paulo': 'BR',
  'America/Noronha': 'BR',
  'America/Belem': 'BR',
  'America/Fortaleza': 'BR',
  'America/Recife': 'BR',
  'America/Araguaina': 'BR',
  'America/Maceio': 'BR',
  'America/Bahia': 'BR',
  'America/Campo_Grande': 'BR',
  'America/Cuiaba': 'BR',
  'America/Santarem': 'BR',
  'America/Porto_Velho': 'BR',
  'America/Boa_Vista': 'BR',
  'America/Manaus': 'BR',
  'America/Eirunepe': 'BR',
  'America/Rio_Branco': 'BR',
  // Mexico
  'America/Mexico_City': 'MX',
  'America/Cancun': 'MX',
  'America/Merida': 'MX',
  'America/Monterrey': 'MX',
  'America/Matamoros': 'MX',
  'America/Chihuahua': 'MX',
  'America/Ciudad_Juarez': 'MX',
  'America/Ojinaga': 'MX',
  'America/Mazatlan': 'MX',
  'America/Bahia_Banderas': 'MX',
  'America/Hermosillo': 'MX',
  'America/Tijuana': 'MX',
}

/** Legacy zone families that each belong to one country ("Australia/Sydney", "US/Eastern", "Canada/Pacific"). */
const COUNTRY_BY_ZONE_PREFIX: Readonly<Record<string, string>> = {
  'Australia/': 'AU',
  'US/': 'US',
  'Canada/': 'CA',
  'Brazil/': 'BR',
  'Mexico/': 'MX',
  'America/Indiana/': 'US',
  'America/Kentucky/': 'US',
  'America/North_Dakota/': 'US',
}

/** The country a time zone belongs to, or undefined when the zone is shared or unknown. */
export function countryForTimeZone(timeZone: string): string | undefined {
  const exact = COUNTRY_BY_TIME_ZONE[timeZone]
  if (exact) return exact
  const prefix = Object.keys(COUNTRY_BY_ZONE_PREFIX).find((candidate) => timeZone.startsWith(candidate))
  return prefix ? COUNTRY_BY_ZONE_PREFIX[prefix] : undefined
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
  const fromTimeZone = timeZone ? currencyForCountry(countryForTimeZone(timeZone)) : null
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
