export type Env = Readonly<Record<string, string | undefined>>

export class NotConfiguredError extends Error {}
export class UpstreamError extends Error {}

const PRO_BASE = 'https://pro-api.coingecko.com/api/v3'
const PUBLIC_BASE = 'https://api.coingecko.com/api/v3'
// Without a key CoinGecko refuses /onchain; GeckoTerminal serves the same paths minus that prefix.
const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2'
const ONCHAIN_PREFIX = '/onchain'

interface Target {
  readonly url: string
  readonly headers: Record<string, string>
}

/** Where a request goes and how it authenticates, for the configured plan. */
function resolveTarget(env: Env, path: string): Target {
  const key = env.COINGECKO_API_KEY
  if (env.COINGECKO_PLAN === 'keyless') {
    // Keyless is rate-limited public data, fine on a laptop and never good enough for real users.
    if (env.VERCEL_ENV === 'production') throw new NotConfiguredError('The keyless plan is for development only')
    const isOnchain = path.startsWith(`${ONCHAIN_PREFIX}/`)
    const url = isOnchain ? `${GECKOTERMINAL_BASE}${path.slice(ONCHAIN_PREFIX.length)}` : `${PUBLIC_BASE}${path}`
    return { url, headers: {} }
  }
  if (!key) throw new NotConfiguredError('COINGECKO_API_KEY is not set')
  if (env.COINGECKO_PLAN === 'demo') return { url: `${PUBLIC_BASE}${path}`, headers: { 'x-cg-demo-api-key': key } }
  return { url: `${PRO_BASE}${path}`, headers: { 'x-cg-pro-api-key': key } }
}

const UPSTREAM_TIMEOUT_MS = 8000

export interface CoinGeckoClient {
  /** `path` must be built from validated values only; it is never caller-supplied. */
  get(path: string, params?: Record<string, string>, options?: { readonly timeoutMs?: number }): Promise<unknown>
}

export function createCoinGecko(env: Env, fetchImpl: typeof fetch): CoinGeckoClient {
  return {
    async get(path, params = {}, { timeoutMs = UPSTREAM_TIMEOUT_MS } = {}) {
      const target = resolveTarget(env, path)
      const url = new URL(target.url)
      for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value)

      let response: Response
      try {
        response = await fetchImpl(url, {
          headers: { accept: 'application/json', ...target.headers },
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch {
        throw new UpstreamError(`CoinGecko request failed: ${path}`)
      }
      if (!response.ok) throw new UpstreamError(`CoinGecko answered ${response.status}: ${path}`)

      try {
        return await response.json()
      } catch {
        throw new UpstreamError(`CoinGecko sent a non-JSON body: ${path}`)
      }
    },
  }
}
