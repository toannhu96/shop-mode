import { describe, expect, test } from 'vitest'

import { parseSolanaPay } from './parse-solana-pay'

const MERCHANT = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const REFERENCE = '4vMsoUT2BWatFweudnQM1xedRLfJgJ7hswhcpz4xgBTy'

describe('parseSolanaPay', () => {
  test('reads a full transfer request', () => {
    const url = `solana:${MERCHANT}?amount=4.25&spl-token=${USDC}&reference=${REFERENCE}&label=Corner%20Shop&message=Order%20%2312&memo=INV-12`

    expect(parseSolanaPay(url)).toEqual({
      kind: 'transfer',
      recipient: MERCHANT,
      amount: '4.25',
      splToken: USDC,
      references: [REFERENCE],
      label: 'Corner Shop',
      message: 'Order #12',
      memo: 'INV-12',
    })
  })

  test('treats a request without spl-token as a SOL payment with no fixed amount', () => {
    expect(parseSolanaPay(`solana:${MERCHANT}`)).toEqual({
      kind: 'transfer',
      recipient: MERCHANT,
      amount: null,
      splToken: null,
      references: [],
      label: null,
      message: null,
      memo: null,
    })
  })

  test('keeps every reference key', () => {
    const result = parseSolanaPay(`solana:${MERCHANT}?reference=${REFERENCE}&reference=${USDC}`)

    expect(result).toMatchObject({ references: [REFERENCE, USDC] })
  })

  test('keeps the amount as text so no precision is lost', () => {
    const result = parseSolanaPay(`solana:${MERCHANT}?amount=0.000000001`)

    expect(result).toMatchObject({ amount: '0.000000001' })
  })

  test('recognises a transaction request link', () => {
    const result = parseSolanaPay('solana:https%3A%2F%2Fshop.example%2Fapi%2Fpay%3Forder%3D12')

    expect(result).toEqual({ kind: 'transaction-request', link: 'https://shop.example/api/pay?order=12' })
  })

  test('keeps a plus sign in a transaction request link', () => {
    const result = parseSolanaPay('solana:https://shop.example/pay?tag=a+b')

    expect(result).toEqual({ kind: 'transaction-request', link: 'https://shop.example/pay?tag=a+b' })
  })

  test.each([
    ['a link that hides its real host', 'solana:https://shop.example@evil.example/pay'],
    ['plain text', 'hello'],
    ['a web link', 'https://example.com'],
    ['another scheme', `bitcoin:${MERCHANT}`],
    ['an invalid recipient', 'solana:not-an-address?amount=1'],
    ['a negative amount', `solana:${MERCHANT}?amount=-1`],
    ['a non-numeric amount', `solana:${MERCHANT}?amount=1e3`],
    ['an amount with too many decimals', `solana:${MERCHANT}?amount=1.0000000001`],
    ['an invalid token address', `solana:${MERCHANT}?spl-token=xyz`],
    ['an invalid reference', `solana:${MERCHANT}?reference=0OIl`],
    ['an http transaction request', 'solana:http://shop.example/pay'],
    ['empty text', ''],
  ])('returns null for %s', (_label, input) => {
    expect(parseSolanaPay(input)).toBeNull()
  })
})
