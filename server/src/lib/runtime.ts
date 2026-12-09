import type { Deps } from './handler.js'
import { createRateLimiter } from './rate-limit.js'

const REQUESTS_PER_MINUTE = 120
const ONE_MINUTE_MS = 60_000

/** Real dependencies for deployed functions. Tests build their own. */
export const runtimeDeps: Deps = {
  env: process.env,
  fetch: (input, init) => fetch(input, init),
  rateLimiter: createRateLimiter({ limit: REQUESTS_PER_MINUTE, windowMs: ONE_MINUTE_MS }),
}
