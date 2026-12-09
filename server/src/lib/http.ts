export interface Envelope<T> {
  readonly success: boolean
  readonly data: T | null
  readonly error: string | null
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' } as const

export function ok<T>(data: T, cacheSeconds: number, staleSeconds: number): Response {
  const body: Envelope<T> = { success: true, data, error: null }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      ...JSON_HEADERS,
      'cache-control': `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${staleSeconds}`,
    },
  })
}

export function fail(status: number, message: string, extraHeaders: Record<string, string> = {}): Response {
  const body: Envelope<never> = { success: false, data: null, error: message }
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, 'cache-control': 'no-store', ...extraHeaders },
  })
}
