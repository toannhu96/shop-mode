import { getCurrencySpec } from './currencies'

/** Price as a shopper would read it locally, e.g. "₫25,000" or "$2.50". */
export function formatFiat(amount: number, currency: string): string {
  const { decimals } = getCurrencySpec(currency)
  try {
    return new Intl.NumberFormat(undefined, {
      currency,
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
      style: 'currency',
    }).format(amount)
  } catch {
    // Unknown currency code for this device's Intl data.
    return `${amount.toFixed(decimals)} ${currency}`
  }
}
