/** Fiat currencies the app can read off a price tag. Keep in step with the app's currency table. */
export const SUPPORTED_FIAT = [
  'USD', 'EUR', 'GBP', 'JPY', 'CNY', 'VND', 'KRW', 'IDR', 'THB', 'INR', 'MYR', 'PHP',
  'SGD', 'AUD', 'CAD', 'HKD', 'NZD', 'BRL', 'MXN', 'TRY', 'NGN', 'CHF', 'PLN',
] as const

export type FiatCode = (typeof SUPPORTED_FIAT)[number]
