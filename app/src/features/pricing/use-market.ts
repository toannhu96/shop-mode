import { useQuery } from '@tanstack/react-query'

import { ApiNotConfiguredError, fetchRates, fetchTokenPrices } from '@/lib/api'

import { usdPricesByMint } from './usd-prices'

const RATES_REFRESH_MS = 60_000
const PRICES_REFRESH_MS = 6_000

const retryUnlessUnconfigured = (count: number, error: Error) =>
  !(error instanceof ApiNotConfiguredError) && count < 2

/** Fiat rates and live token prices from our server (CoinGecko data). */
export function useMarket(mints: readonly string[]) {
  const rates = useQuery({
    queryFn: fetchRates,
    queryKey: ['rates'],
    refetchInterval: RATES_REFRESH_MS,
    retry: retryUnlessUnconfigured,
  })
  const prices = useQuery({
    enabled: mints.length > 0,
    queryFn: () => fetchTokenPrices(mints),
    queryKey: ['token-prices', ...mints],
    refetchInterval: PRICES_REFRESH_MS,
    retry: retryUnlessUnconfigured,
  })

  const usdByMint = usdPricesByMint(prices.data?.prices, rates.data?.fiatPerUsdc)
  const isUnavailable = rates.isError || prices.isError

  return { fiatPerUsdc: rates.data?.fiatPerUsdc ?? null, usdByMint, isUnavailable }
}
