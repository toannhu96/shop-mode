export interface RateLimitResult {
  readonly allowed: boolean
  readonly retryAfterSeconds: number
}

export interface RateLimiter {
  check(key: string): RateLimitResult
}

interface RateLimiterOptions {
  readonly limit: number
  readonly windowMs: number
  readonly now?: () => number
}

const MS_PER_SECOND = 1000
const MAX_TRACKED_KEYS = 5000

/**
 * Fixed-window limiter held in memory. On serverless this is per warm instance,
 * so it blunts bursts from one caller rather than enforcing a global quota.
 */
export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimiterOptions): RateLimiter {
  const windows = new Map<string, { startedAt: number; count: number }>()

  return {
    check(key) {
      const time = now()
      const current = windows.get(key)
      const isExpired = !current || time - current.startedAt >= windowMs
      const next = isExpired ? { startedAt: time, count: 1 } : { startedAt: current.startedAt, count: current.count + 1 }

      if (windows.size >= MAX_TRACKED_KEYS && !windows.has(key)) windows.clear()
      windows.set(key, next)

      const retryAfterSeconds = Math.ceil((next.startedAt + windowMs - time) / MS_PER_SECOND)
      return { allowed: next.count <= limit, retryAfterSeconds }
    },
  }
}
