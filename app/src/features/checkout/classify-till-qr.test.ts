import { describe, expect, it } from 'vitest'

import { classifyTillQr } from './classify-till-qr'
import { crc16 } from './parse-emv-qr'

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`
const withCrc = (body: string) => body + crc16(body).toString(16).toUpperCase().padStart(4, '0')

describe('classifyTillQr', () => {
  it('reads a Solana Pay transfer as something Shop Mode can pay', () => {
    const result = classifyTillQr('solana:7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU?amount=0.5&label=Demo')

    expect(result.kind).toBe('transfer')
    expect(result.kind === 'transfer' && result.request.amount).toBe('0.5')
  })

  it('recognises a Solana Pay transaction request, which is not supported yet', () => {
    expect(classifyTillQr('solana:https://shop.example/pay').kind).toBe('transaction-request')
  })

  it('recognises a bank QR so the shopper is told it is not a crypto till', () => {
    const vietQr = withCrc(
      field('00', '01') + field('01', '12') + field('53', '704') + field('54', '189000') + field('58', 'VN') + '6304',
    )

    const result = classifyTillQr(vietQr)

    expect(result.kind).toBe('bank')
  })

  it('reports anything else as unknown', () => {
    expect(classifyTillQr('https://example.com').kind).toBe('unknown')
  })
})
