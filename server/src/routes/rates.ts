import { z } from 'zod'

import { SUPPORTED_FIAT, type FiatCode } from '../lib/fiat.js'
import { type Deps, createHandler } from '../lib/handler.js'
import { UpstreamError } from '../lib/coingecko.js'
import { ok } from '../lib/http.js'

const USDC_ID = 'usd-coin'
const CACHE_SECONDS = 30
const STALE_SECONDS = 300

const isFiatCode = (value: string): value is FiatCode => (SUPPORTED_FIAT as readonly string[]).includes(value)

const querySchema = z
  .string()
  .transform((value) => [...new Set(value.split(',').map((code) => code.trim().toUpperCase()))].sort())
  .pipe(z.array(z.string().refine(isFiatCode, 'Unsupported currency.')).min(1, 'Unsupported currency.'))

const upstreamSchema = z.object({
  [USDC_ID]: z.record(z.string(), z.number().nullable()),
})

/** How much of each fiat currency one USDC is worth, from CoinGecko. */
export function createRatesHandler(deps: Deps) {
  return createHandler(deps, async (request, coingecko) => {
    const requested = new URL(request.url).searchParams.get('vs')
    const codes = requested === null ? [...SUPPORTED_FIAT] : querySchema.parse(requested)

    const raw = await coingecko.get('/simple/price', {
      ids: USDC_ID,
      vs_currencies: codes.map((code) => code.toLowerCase()).join(','),
      include_last_updated_at: 'true',
    })
    const parsed = upstreamSchema.safeParse(raw)
    if (!parsed.success) throw new UpstreamError('Unexpected /simple/price shape')

    const row = parsed.data[USDC_ID]
    const fiatPerUsdc = Object.fromEntries(
      codes.flatMap((code) => {
        const value = row[code.toLowerCase()]
        return typeof value === 'number' && value > 0 ? [[code, value] as const] : []
      }),
    )
    return ok(
      { fiatPerUsdc, updatedAt: row.last_updated_at ?? null, source: 'CoinGecko' },
      CACHE_SECONDS,
      STALE_SECONDS,
    )
  })
}
