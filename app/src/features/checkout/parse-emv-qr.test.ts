import { describe, expect, test } from 'vitest'

import { crc16, parseEmvQr } from './parse-emv-qr'

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`

/** Build a merchant QR payload the way a bank app would, with a correct checksum. */
function buildQr(fields: string, options: { corruptCrc?: boolean } = {}): string {
  const body = `${field('00', '01')}${fields}6304`
  const checksum = crc16(body).toString(16).toUpperCase().padStart(4, '0')
  return body + (options.corruptCrc ? '0000' : checksum)
}

const vietQr = buildQr(
  field('01', '12') +
    field('38', field('00', 'A000000727') + field('01', field('00', '970415') + field('01', '113366668888'))) +
    field('53', '704') +
    field('54', '189000') +
    field('58', 'VN') +
    field('59', 'CO.OPMART NGUYEN DINH CHIEU') +
    field('60', 'HO CHI MINH'),
)

describe('crc16', () => {
  test('matches the published CRC-16/CCITT-FALSE check value', () => {
    expect(crc16('123456789')).toBe(0x29b1)
  })
})

describe('parseEmvQr', () => {
  test('reads a dynamic VietQR with amount, merchant and scheme', () => {
    expect(parseEmvQr(vietQr)).toEqual({
      scheme: 'VietQR',
      isDynamic: true,
      currency: 'VND',
      amount: 189000,
      merchantName: 'CO.OPMART NGUYEN DINH CHIEU',
      merchantCity: 'HO CHI MINH',
      country: 'VN',
    })
  })

  test.each([
    ['PromptPay', 'A000000677010111', '764', 'THB', 'TH'],
    ['PIX', 'br.gov.bcb.pix', '986', 'BRL', 'BR'],
    ['QRIS', 'ID.CO.QRIS.WWW', '360', 'IDR', 'ID'],
    ['DuitNow', 'A000000615', '458', 'MYR', 'MY'],
  ])('recognises %s', (scheme, guid, currencyNumber, currency, country) => {
    const qr = buildQr(
      field('01', '12') + field('26', field('00', guid)) + field('53', currencyNumber) + field('54', '59.50') + field('58', country) + field('59', 'SHOP'),
    )

    expect(parseEmvQr(qr)).toMatchObject({ scheme, currency, amount: 59.5, country })
  })

  test('reports a static code as having no amount', () => {
    const qr = buildQr(field('01', '11') + field('26', field('00', 'A000000727')) + field('53', '704') + field('58', 'VN') + field('59', 'TAP HOA'))

    expect(parseEmvQr(qr)).toMatchObject({ isDynamic: false, amount: null })
  })

  test('labels an unknown network as a generic bank QR', () => {
    const qr = buildQr(field('26', field('00', 'com.unknown.bank')) + field('53', '840') + field('58', 'US') + field('59', 'DELI'))

    expect(parseEmvQr(qr)).toMatchObject({ scheme: 'Bank QR', currency: 'USD' })
  })

  test('tolerates surrounding whitespace from the scanner', () => {
    expect(parseEmvQr(`  ${vietQr}\n`)).not.toBeNull()
  })

  test.each([
    ['a wrong checksum', buildQr(field('53', '704') + field('59', 'X'), { corruptCrc: true })],
    ['a truncated payload', vietQr.slice(0, 40)],
    ['a checksum that is not hex', `${vietQr.slice(0, -2)}zz`],
    ['a field longer than the payload', `${field('00', '01')}5999SHOP6304ABCD`],
    ['a Solana Pay link', 'solana:7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'],
    ['a web link', 'https://example.com'],
    ['empty text', ''],
  ])('returns null for %s', (_label, input) => {
    expect(parseEmvQr(input)).toBeNull()
  })
})
