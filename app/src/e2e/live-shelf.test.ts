import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, test } from 'vitest'

import { fiatToToken, formatTokenAmount } from '@/features/pricing/convert'
import { DEFAULT_TOKENS } from '@/features/pricing/tokens'
import { type TextFrame, detectPrices } from '@/features/scan/detect-prices'
import { fetchRates, fetchTokenPrices } from '@/lib/api'

/**
 * The whole chain against live data: shelf photo text -> price detector -> the app's API client ->
 * our server -> CoinGecko. Needs the server running, so it only runs when asked:
 *   LIVE_E2E=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:3001 pnpm test
 */
const isLive = process.env.LIVE_E2E === '1'
const SHELVES = ['shelf-1', 'shelf-2', 'shelf-3']

const shelf = (name: string): TextFrame =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../features/scan/fixtures/${name}.json`, import.meta.url)), 'utf8'),
  ) as TextFrame

describe.skipIf(!isLive)('shelf photo to token amounts, live', () => {
  test('every detected price converts to each default token with live CoinGecko rates', async () => {
    const [rates, prices] = await Promise.all([fetchRates(), fetchTokenPrices(DEFAULT_TOKENS.map((t) => t.mint))])
    const usdByMint = new Map(prices.prices.map((price) => [price.mint, price.usd]))
    const report = [`1 USDC = ${rates.fiatPerUsdc.VND} VND (${rates.source})`]

    for (const name of SHELVES) {
      const frame = shelf(name)
      const viewSize = { width: frame.width, height: frame.height }
      const detections = detectPrices(frame, { defaultCurrency: 'VND', viewSize })
      expect(detections.length).toBeGreaterThan(0)

      for (const { price } of detections) {
        const cells = DEFAULT_TOKENS.map((token) => {
          const amount = fiatToToken({
            amount: price.amount,
            currency: price.currency,
            fiatPerUsdc: rates.fiatPerUsdc,
            tokenUsd: usdByMint.get(token.mint) ?? 0,
          })
          expect(amount).toBeGreaterThan(0)
          return `${formatTokenAmount(amount ?? 0)} ${token.symbol}`
        })
        report.push(`${name} | ${price.amount} ${price.currency} | ${cells.join(' | ')}`)
      }
    }
    process.stderr.write(`${report.join('\n')}\n`)
  })
})
