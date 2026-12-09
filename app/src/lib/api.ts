import { z } from 'zod'

const REQUEST_TIMEOUT_MS = 8000

const envelopeSchema = z.object({ success: z.boolean(), data: z.unknown(), error: z.string().nullable() })

const ratesSchema = z.object({
  fiatPerUsdc: z.record(z.string(), z.number()),
  updatedAt: z.number().nullable(),
  source: z.string(),
})

const pricesSchema = z.object({
  prices: z.array(
    z.object({
      mint: z.string(),
      usd: z.number(),
      change24hPct: z.number().nullable(),
      reserveUsd: z.number().nullable(),
    }),
  ),
  updatedAt: z.number(),
  source: z.string(),
})

export type Rates = z.infer<typeof ratesSchema>
export type TokenPrices = z.infer<typeof pricesSchema>

export class ApiNotConfiguredError extends Error {}
export class ApiError extends Error {}

/** Our own server. The CoinGecko key lives there and never in this app. */
function baseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL
  if (!url) throw new ApiNotConfiguredError('EXPO_PUBLIC_API_URL is not set')
  return url.replace(/\/$/, '')
}

async function getJson<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
  let response: Response
  try {
    response = await fetch(`${baseUrl()}${path}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch (error) {
    if (error instanceof ApiNotConfiguredError) throw error
    throw new ApiError('Could not reach the price server.')
  }
  const envelope = envelopeSchema.safeParse(await response.json().catch(() => null))
  if (!envelope.success) throw new ApiError('The price server sent an unexpected answer.')
  if (!envelope.data.success) throw new ApiError(envelope.data.error ?? 'The price server reported an error.')

  const data = schema.safeParse(envelope.data.data)
  if (!data.success) throw new ApiError('The price server sent an unexpected answer.')
  return data.data
}

export const fetchRates = (): Promise<Rates> => getJson('/api/rates', ratesSchema)

export const fetchTokenPrices = (mints: readonly string[]): Promise<TokenPrices> =>
  getJson(`/api/prices?mints=${mints.map(encodeURIComponent).join(',')}`, pricesSchema)
