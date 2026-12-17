import { z } from 'zod'

import { type CoinGeckoClient, UpstreamError } from '../lib/coingecko.js'
import { type Deps, createHandler } from '../lib/handler.js'
import { ok } from '../lib/http.js'
import { type CoinPrice, coinIdsFor, coinPricesByMint } from '../lib/stablecoins.js'

const MAX_MINTS = 30
const CACHE_SECONDS = 5
const STALE_SECONDS = 30
// The app waits 8 s for the whole answer; the stablecoin lookup runs alongside the onchain call and
// gets a shorter budget, so it can never hold the other prices past that.
const FALLBACK_TIMEOUT_MS = 2500
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

const querySchema = z
  .string({ error: 'Pass ?mints= with one or more token addresses.' })
  .transform((value) => value.split(','))
  .pipe(
    z
      .array(z.string().regex(SOLANA_ADDRESS, 'Each mint must be a Solana token address.'))
      .min(1, 'Pass at least one mint.')
      .max(MAX_MINTS, `Pass at most ${MAX_MINTS} mints.`),
  )

const numberMap = z.record(z.string(), z.string().nullable()).optional()

const upstreamSchema = z.object({
  data: z.object({
    attributes: z.object({
      token_prices: z.record(z.string(), z.string().nullable()),
      h24_price_change_percentage: numberMap,
      total_reserve_in_usd: numberMap,
    }),
  }),
})

function toNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Coin-level prices for the requested stablecoins, used where the onchain endpoint leaves one without
 * a price (it always does for USDC). A failure here only leaves those tokens out, as before; it never
 * fails the whole answer.
 */
async function stablecoinPrices(
  coingecko: CoinGeckoClient,
  mints: readonly string[],
): Promise<ReadonlyMap<string, CoinPrice>> {
  const ids = coinIdsFor(mints)
  if (ids.length === 0) return new Map()
  try {
    const body = await coingecko.get(
      '/simple/price',
      { ids: ids.join(','), vs_currencies: 'usd', include_24hr_change: 'true' },
      { timeoutMs: FALLBACK_TIMEOUT_MS },
    )
    return coinPricesByMint(mints, body)
  } catch (error) {
    console.error('[upstream] stablecoin fallback failed', error instanceof Error ? error.message : 'unknown error')
    return new Map()
  }
}

/** Live USD price, 24h change and pool depth for Solana tokens, from CoinGecko onchain data. */
export function createPricesHandler(deps: Deps) {
  return createHandler(deps, async (request, coingecko) => {
    const requested = querySchema.parse(new URL(request.url).searchParams.get('mints') ?? undefined)
    // De-duplicated and sorted so equivalent requests cost one upstream call.
    const mints = [...new Set(requested)].sort()

    const onchainRequest = coingecko.get(`/onchain/simple/networks/solana/token_price/${mints.join(',')}`, {
      include_24hr_price_change: 'true',
      include_total_reserve_in_usd: 'true',
    })
    // Started alongside the onchain call, so the stablecoin lookup adds no wait on top of it.
    const fallbackRequest = stablecoinPrices(coingecko, mints)
    const raw = await onchainRequest
    const parsed = upstreamSchema.safeParse(raw)
    if (!parsed.success) throw new UpstreamError('Unexpected onchain token_price shape')

    const { token_prices, h24_price_change_percentage, total_reserve_in_usd } = parsed.data.data.attributes
    const fallback = await fallbackRequest

    const prices = mints.flatMap((mint) => {
      const usd = toNumber(token_prices[mint])
      if (usd === null) {
        const coin = fallback.get(mint)
        return coin ? [{ mint, usd: coin.usd, change24hPct: coin.change24hPct, reserveUsd: null }] : []
      }
      return [
        {
          mint,
          usd,
          change24hPct: toNumber(h24_price_change_percentage?.[mint]),
          reserveUsd: toNumber(total_reserve_in_usd?.[mint]),
        },
      ]
    })
    return ok({ prices, updatedAt: Math.floor(Date.now() / 1000), source: 'CoinGecko' }, CACHE_SECONDS, STALE_SECONDS)
  })
}
