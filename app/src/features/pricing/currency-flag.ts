/** The country (or union) whose flag stands for each currency the app can read. */
const REGION_BY_CURRENCY: Readonly<Record<string, string>> = {
  AUD: 'AU',
  BRL: 'BR',
  CAD: 'CA',
  CHF: 'CH',
  CNY: 'CN',
  EUR: 'EU',
  GBP: 'GB',
  HKD: 'HK',
  IDR: 'ID',
  INR: 'IN',
  JPY: 'JP',
  KRW: 'KR',
  MXN: 'MX',
  MYR: 'MY',
  NGN: 'NG',
  NZD: 'NZ',
  PHP: 'PH',
  PLN: 'PL',
  SGD: 'SG',
  THB: 'TH',
  TRY: 'TR',
  USD: 'US',
  VND: 'VN',
}

/** Flag emoji are two "regional indicator" letters; this is how far those sit from A–Z. */
const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 'A'.charCodeAt(0)

/** The flag emoji for a currency, e.g. "🇻🇳" for VND, or null when the currency is not one we know. */
export function flagForCurrency(currency: string): string | null {
  const region = REGION_BY_CURRENCY[currency.toUpperCase()]
  if (!region) return null
  return [...region].map((letter) => String.fromCodePoint(letter.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET)).join('')
}
