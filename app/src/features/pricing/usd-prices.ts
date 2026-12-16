import { DEFAULT_TOKENS } from './tokens'

const USDC_MINT = DEFAULT_TOKENS.find((token) => token.symbol === 'USDC')?.mint
const USD = 'USD'

interface TokenPrice {
  readonly mint: string
  readonly usd: number
}

/**
 * The USD price of each token. CoinGecko's onchain prices can leave USDC out (it prices tokens from
 * their pools, and USDC is what the pools are quoted in), so USDC falls back to the USD rate the fiat
 * rates already carry: one USDC is worth `fiatPerUsdc.USD` dollars.
 */
export function usdPricesByMint(
  prices: readonly TokenPrice[] | undefined,
  fiatPerUsdc: Readonly<Record<string, number>> | null | undefined,
): ReadonlyMap<string, number> {
  const byMint = new Map((prices ?? []).map((price) => [price.mint, price.usd]))
  const usdPerUsdc = fiatPerUsdc?.[USD]
  if (USDC_MINT && !byMint.has(USDC_MINT) && typeof usdPerUsdc === 'number' && usdPerUsdc > 0) {
    byMint.set(USDC_MINT, usdPerUsdc)
  }
  return byMint
}
