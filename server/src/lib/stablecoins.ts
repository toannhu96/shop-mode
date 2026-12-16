/**
 * Solana stablecoins whose onchain price CoinGecko can leave empty. Its onchain endpoint prices a
 * token from its pools, and for USDC (the token every pool is quoted in) it answers with no price
 * at all. The coin-level price of the same token is always there, so it fills the gap.
 */
export const STABLECOIN_COIN_IDS: Readonly<Record<string, string>> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 'usd-coin',
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 'tether',
}

/** The CoinGecko coin ids to look up for the mints that came back without a price. */
export function coinIdsFor(missingMints: readonly string[]): string[] {
  return [...new Set(missingMints.flatMap((mint) => STABLECOIN_COIN_IDS[mint] ?? []))].sort()
}

export interface CoinPrice {
  readonly usd: number
  readonly change24hPct: number | null
}

/** Reads `/simple/price?ids=…&vs_currencies=usd&include_24hr_change=true` into a price per mint. */
export function coinPricesByMint(missingMints: readonly string[], body: unknown): ReadonlyMap<string, CoinPrice> {
  const prices = new Map<string, CoinPrice>()
  if (typeof body !== 'object' || body === null) return prices
  for (const mint of missingMints) {
    const id = STABLECOIN_COIN_IDS[mint]
    const row = id ? (body as Record<string, unknown>)[id] : undefined
    if (typeof row !== 'object' || row === null) continue
    const { usd, usd_24h_change: change } = row as Record<string, unknown>
    if (typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0) continue
    prices.set(mint, { usd, change24hPct: typeof change === 'number' && Number.isFinite(change) ? change : null })
  }
  return prices
}
