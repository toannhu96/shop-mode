import type { ParsedPrice } from '@/features/pricing/parse-price'

export type Basket = readonly ParsedPrice[]

export interface BasketTotal {
  readonly amount: number
  readonly currency: string
}

export const addToBasket = (basket: Basket, price: ParsedPrice): Basket => [...basket, price]

/** Undo: takes back the item added last. */
export const removeLastFromBasket = (basket: Basket): Basket => (basket.length === 0 ? basket : basket.slice(0, -1))

/** One total per currency, in the order each currency first went into the basket. */
export function basketTotals(basket: Basket): readonly BasketTotal[] {
  return basket.reduce<readonly BasketTotal[]>((totals, { amount, currency }) => {
    const hasCurrency = totals.some((total) => total.currency === currency)
    if (!hasCurrency) return [...totals, { amount, currency }]
    return totals.map((total) => (total.currency === currency ? { ...total, amount: total.amount + amount } : total))
  }, [])
}
