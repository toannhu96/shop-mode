import { describe, expect, test, vi } from 'vitest'

import { createRateLimiter } from '../lib/rate-limit.js'
import { createPricesHandler } from './prices.js'
import { createRatesHandler } from './rates.js'

const FAKE_CG_VALUE = 'CG-placeholder-for-tests'
const SOL_MINT = 'So11111111111111111111111111111111111111112'
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
// A valid address that is not a known stablecoin; the mocked answers leave it without a price.
const OTHER_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function setup(upstream: (url: URL, init?: RequestInit) => Response, env: Record<string, string | undefined> = {}) {
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    upstream(new URL(String(input)), init),
  )
  const deps = {
    env: { COINGECKO_API_KEY: FAKE_CG_VALUE, COINGECKO_PLAN: 'pro', ...env },
    fetch: fetchMock as unknown as typeof fetch,
    rateLimiter: createRateLimiter({ limit: 100, windowMs: 60_000 }),
  }
  return { deps, fetchMock }
}

const get = (path: string) => new Request(`https://server.test${path}`, { headers: { 'x-forwarded-for': '1.2.3.4' } })

describe('GET /api/rates', () => {
  const upstream = () =>
    jsonResponse({ 'usd-coin': { usd: 0.9998, vnd: 26010, eur: 0.92, last_updated_at: 1796400000 } })

  test('returns how much of each fiat currency one USDC is worth', async () => {
    const { deps } = setup(upstream)

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd,vnd,eur'))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body).toEqual({
      success: true,
      data: { fiatPerUsdc: { USD: 0.9998, VND: 26010, EUR: 0.92 }, updatedAt: 1796400000, source: 'CoinGecko' },
      error: null,
    })
  })

  test('sends the key to the paid CoinGecko host in a header, never in the URL', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createRatesHandler(deps)(get('/api/rates?vs=usd'))
    const [url, init] = fetchMock.mock.calls[0]!

    expect(String(url)).toContain('https://pro-api.coingecko.com/api/v3/simple/price')
    expect(String(url)).not.toContain(FAKE_CG_VALUE)
    expect(new Headers(init?.headers).get('x-cg-pro-api-key')).toBe(FAKE_CG_VALUE)
  })

  test('uses the demo host and header when the plan is demo', async () => {
    const { deps, fetchMock } = setup(upstream, { COINGECKO_PLAN: 'demo' })

    await createRatesHandler(deps)(get('/api/rates?vs=usd'))
    const [url, init] = fetchMock.mock.calls[0]!

    expect(String(url)).toContain('https://api.coingecko.com/api/v3/simple/price')
    expect(new Headers(init?.headers).get('x-cg-demo-api-key')).toBe(FAKE_CG_VALUE)
  })

  test('defaults to every supported currency when vs is omitted', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createRatesHandler(deps)(get('/api/rates'))
    const requested = new URL(String(fetchMock.mock.calls[0]![0])).searchParams.get('vs_currencies') ?? ''

    expect(requested.split(',')).toEqual(expect.arrayContaining(['usd', 'vnd', 'eur', 'jpy', 'thb']))
  })

  test('asks upstream for each currency once, in a stable order', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createRatesHandler(deps)(get('/api/rates?vs=vnd,usd,VND,eur,usd'))
    const requested = new URL(String(fetchMock.mock.calls[0]![0])).searchParams.get('vs_currencies')

    expect(requested).toBe('eur,usd,vnd')
  })

  test('lets the edge cache the answer briefly', async () => {
    const { deps } = setup(upstream)

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))

    expect(response.headers.get('cache-control')).toMatch(/s-maxage=\d+/)
  })

  test('rejects a currency that is not on the allow-list', async () => {
    const { deps, fetchMock } = setup(upstream)

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd,../../coins'))
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body.success).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('answers 503 without calling upstream when the key is not configured', async () => {
    const { deps, fetchMock } = setup(upstream, { COINGECKO_API_KEY: undefined })

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))

    expect(response.status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('hides upstream details and the key when CoinGecko fails', async () => {
    const { deps } = setup(() => jsonResponse({ status: { error_message: `bad key ${FAKE_CG_VALUE}` } }, 401))

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))
    const text = await response.text()

    expect(response.status).toBe(502)
    expect(text).not.toContain(FAKE_CG_VALUE)
    expect(JSON.parse(text)).toMatchObject({ success: false, data: null })
  })

  test('answers 502 when the upstream body has an unexpected shape', async () => {
    const { deps } = setup(() => jsonResponse({ nope: true }))

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))

    expect(response.status).toBe(502)
  })

  test('answers 429 once a caller exceeds the limit', async () => {
    const { deps } = setup(upstream)
    const handler = createRatesHandler({ ...deps, rateLimiter: createRateLimiter({ limit: 2, windowMs: 60_000 }) })

    await handler(get('/api/rates?vs=usd'))
    await handler(get('/api/rates?vs=usd'))
    const response = await handler(get('/api/rates?vs=usd'))

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).not.toBeNull()
  })
})

describe('GET /api/prices', () => {
  const upstream = () =>
    jsonResponse({
      data: {
        id: 'x',
        type: 'simple_token_price',
        attributes: {
          token_prices: { [SOL_MINT]: '151.25', [USDC_MINT]: '0.9998' },
          h24_price_change_percentage: { [SOL_MINT]: '-1.5', [USDC_MINT]: '0.01' },
          total_reserve_in_usd: { [SOL_MINT]: '900000000.5', [USDC_MINT]: '500000000' },
        },
      },
    })

  test('returns the USD price, daily change and pool depth for each token', async () => {
    const { deps } = setup(upstream)

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT}`))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.prices).toEqual([
      { mint: USDC_MINT, usd: 0.9998, change24hPct: 0.01, reserveUsd: 500000000 },
      { mint: SOL_MINT, usd: 151.25, change24hPct: -1.5, reserveUsd: 900000000.5 },
    ])
    expect(body.data.source).toBe('CoinGecko')
  })

  test('asks CoinGecko for exactly the requested Solana addresses', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT}`))
    const url = new URL(String(fetchMock.mock.calls[0]![0]))

    expect(url.pathname).toBe(`/api/v3/onchain/simple/networks/solana/token_price/${USDC_MINT},${SOL_MINT}`)
  })

  test('asks upstream for each token once, in a stable order', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT},${SOL_MINT}`))
    const url = new URL(String(fetchMock.mock.calls[0]![0]))

    expect(url.pathname.endsWith(`/token_price/${USDC_MINT},${SOL_MINT}`)).toBe(true)
  })

  test('leaves out tokens CoinGecko has no price for', async () => {
    const { deps, fetchMock } = setup(() =>
      jsonResponse({ data: { id: 'x', type: 't', attributes: { token_prices: { [SOL_MINT]: '151.25' } } } }),
    )

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${OTHER_MINT}`))
    const body = await response.json()

    expect(body.data.prices).toEqual([{ mint: SOL_MINT, usd: 151.25, change24hPct: null, reserveUsd: null }])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  // What CoinGecko really answers for USDC on Solana: the onchain price is null.
  const onchainWithoutUsdc = () =>
    jsonResponse({
      data: { id: 'x', type: 't', attributes: { token_prices: { [SOL_MINT]: '55.27', [USDC_MINT]: null } } },
    })

  test('fills in USDC from its coin price when the onchain price is missing', async () => {
    const { deps, fetchMock } = setup((url) =>
      url.pathname.endsWith('/simple/price')
        ? jsonResponse({ 'usd-coin': { usd: 0.9997, usd_24h_change: 0.02 } })
        : onchainWithoutUsdc(),
    )

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT}`))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.prices).toEqual([
      { mint: USDC_MINT, usd: 0.9997, change24hPct: 0.02, reserveUsd: null },
      { mint: SOL_MINT, usd: 55.27, change24hPct: null, reserveUsd: null },
    ])
    const fallbackUrl = new URL(String(fetchMock.mock.calls[1]![0]))
    expect(fallbackUrl.pathname).toBe('/api/v3/simple/price')
    expect(fallbackUrl.searchParams.get('ids')).toBe('usd-coin')
  })

  test('still answers with the other tokens when the USDC fallback fails', async () => {
    const { deps } = setup((url) =>
      url.pathname.endsWith('/simple/price') ? jsonResponse({}, 500) : onchainWithoutUsdc(),
    )

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT}`))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.prices).toEqual([{ mint: SOL_MINT, usd: 55.27, change24hPct: null, reserveUsd: null }])
  })

  test('looks up no coin prices when no stablecoin is requested', async () => {
    const { deps, fetchMock } = setup(upstream)

    await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT}`))

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('prefers the onchain price when CoinGecko has both', async () => {
    const { deps } = setup((url) =>
      url.pathname.endsWith('/simple/price') ? jsonResponse({ 'usd-coin': { usd: 0.95 } }) : upstream(),
    )

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT},${USDC_MINT}`))
    const body = await response.json()

    expect(body.data.prices[0]).toEqual({ mint: USDC_MINT, usd: 0.9998, change24hPct: 0.01, reserveUsd: 500000000 })
  })

  test.each([
    ['no mints', '/api/prices'],
    ['an empty list', '/api/prices?mints='],
    ['something that is not an address', '/api/prices?mints=../../simple/price'],
    ['an address with a bad character', `/api/prices?mints=${SOL_MINT.slice(0, -1)}0`],
    ['more than thirty addresses', `/api/prices?mints=${Array(31).fill(SOL_MINT).join(',')}`],
  ])('rejects %s with 400 and never calls upstream', async (_label, path) => {
    const { deps, fetchMock } = setup(upstream)

    const response = await createPricesHandler(deps)(get(path))

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('answers 502 when the upstream request throws', async () => {
    const { deps } = setup(() => {
      throw new Error('socket hang up')
    })

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT}`))
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body.error).not.toContain('socket')
  })
})

describe('keyless plan (local development without a key)', () => {
  const ratesUpstream = () => jsonResponse({ 'usd-coin': { usd: 1, vnd: 26000, last_updated_at: 1796400000 } })
  const pricesUpstream = () =>
    jsonResponse({ data: { id: 'x', type: 't', attributes: { token_prices: { [SOL_MINT]: '151.25' } } } })
  const keyless = { COINGECKO_API_KEY: undefined, COINGECKO_PLAN: 'keyless' }

  test('calls the public CoinGecko host with no key header', async () => {
    const { deps, fetchMock } = setup(ratesUpstream, keyless)

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd,vnd'))
    const [url, init] = fetchMock.mock.calls[0]!
    const headers = new Headers(init?.headers)

    expect(response.status).toBe(200)
    expect(String(url)).toContain('https://api.coingecko.com/api/v3/simple/price')
    expect(headers.has('x-cg-pro-api-key')).toBe(false)
    expect(headers.has('x-cg-demo-api-key')).toBe(false)
  })

  test('sends onchain requests to GeckoTerminal, which serves them without a key', async () => {
    const { deps, fetchMock } = setup(pricesUpstream, keyless)

    const response = await createPricesHandler(deps)(get(`/api/prices?mints=${SOL_MINT}`))
    const url = new URL(String(fetchMock.mock.calls[0]![0]))

    expect(response.status).toBe(200)
    expect(url.origin).toBe('https://api.geckoterminal.com')
    expect(url.pathname).toBe(`/api/v2/simple/networks/solana/token_price/${SOL_MINT}`)
  })

  test('still answers 503 when a keyed plan has no key', async () => {
    const { deps, fetchMock } = setup(ratesUpstream, { COINGECKO_API_KEY: undefined, COINGECKO_PLAN: 'demo' })

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))

    expect(response.status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('refuses to run keyless in production, where a real key is required', async () => {
    const { deps, fetchMock } = setup(ratesUpstream, { ...keyless, VERCEL_ENV: 'production' })

    const response = await createRatesHandler(deps)(get('/api/rates?vs=usd'))

    expect(response.status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
