import { ZodError } from 'zod'

import { type CoinGeckoClient, type Env, NotConfiguredError, UpstreamError, createCoinGecko } from './coingecko.js'
import { fail } from './http.js'
import type { RateLimiter } from './rate-limit.js'

export interface Deps {
  readonly env: Env
  readonly fetch: typeof fetch
  readonly rateLimiter: RateLimiter
}

type Route = (request: Request, coingecko: CoinGeckoClient) => Promise<Response>

const HTTP = { badRequest: 400, tooMany: 429, serverError: 500, badGateway: 502, unavailable: 503 } as const

function callerKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') ?? ''
  return forwarded.split(',')[0]?.trim() || 'unknown'
}

function toErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) {
    return fail(HTTP.badRequest, error.issues[0]?.message ?? 'Invalid request.')
  }
  if (error instanceof NotConfiguredError) {
    console.error('[config]', error.message)
    return fail(HTTP.unavailable, 'The server is not configured yet.')
  }
  if (error instanceof UpstreamError) {
    console.error('[upstream]', error.message)
    return fail(HTTP.badGateway, 'Market data is temporarily unavailable.')
  }
  console.error('[unexpected]', error instanceof Error ? error.message : 'unknown error')
  return fail(HTTP.serverError, 'Something went wrong.')
}

/** Shared shell for every route: rate limit, run, and turn any error into a safe envelope. */
export function createHandler(deps: Deps, route: Route) {
  const coingecko = createCoinGecko(deps.env, deps.fetch)

  return async (request: Request): Promise<Response> => {
    const limit = deps.rateLimiter.check(callerKey(request))
    if (!limit.allowed) {
      return fail(HTTP.tooMany, 'Too many requests. Try again shortly.', {
        'retry-after': String(limit.retryAfterSeconds),
      })
    }
    try {
      return await route(request, coingecko)
    } catch (error) {
      return toErrorResponse(error)
    }
  }
}
