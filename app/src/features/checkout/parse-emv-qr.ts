export interface BankQr {
  /** Payment network the code belongs to, e.g. VietQR or PromptPay. */
  readonly scheme: string
  /** Dynamic codes carry the amount; static codes leave it to the payer. */
  readonly isDynamic: boolean
  readonly currency: string | null
  readonly amount: number | null
  readonly merchantName: string | null
  readonly merchantCity: string | null
  readonly country: string | null
}

const TAG = {
  payloadFormat: '00',
  initiationMethod: '01',
  currency: '53',
  amount: '54',
  country: '58',
  merchantName: '59',
  merchantCity: '60',
  crc: '63',
} as const

const MERCHANT_ACCOUNT_FIRST = 26
const MERCHANT_ACCOUNT_LAST = 51
const GUID_SUBTAG = '00'
const DYNAMIC = '12'
const HEADER_LENGTH = 4
const CRC_LENGTH = 4
const CRC_INITIAL = 0xffff
const CRC_POLYNOMIAL = 0x1021
const CRC_TOP_BIT = 0x8000
const BITS_PER_BYTE = 8
const GENERIC_SCHEME = 'Bank QR'

const SCHEME_BY_GUID_PREFIX: readonly (readonly [prefix: string, scheme: string])[] = [
  ['a000000727', 'VietQR'],
  ['a000000677', 'PromptPay'],
  ['br.gov.bcb.pix', 'PIX'],
  ['id.co.qris', 'QRIS'],
  ['a000000615', 'DuitNow'],
  ['sg.paynow', 'PayNow'],
]

const CURRENCY_BY_NUMBER: Readonly<Record<string, string>> = {
  '156': 'CNY', '344': 'HKD', '356': 'INR', '360': 'IDR', '392': 'JPY', '410': 'KRW', '458': 'MYR',
  '608': 'PHP', '702': 'SGD', '704': 'VND', '764': 'THB', '840': 'USD', '978': 'EUR', '986': 'BRL',
}

/** CRC-16/CCITT-FALSE, the checksum EMV merchant QR codes end with. */
export function crc16(text: string): number {
  let crc = CRC_INITIAL
  for (let index = 0; index < text.length; index += 1) {
    crc ^= text.charCodeAt(index) << BITS_PER_BYTE
    for (let bit = 0; bit < BITS_PER_BYTE; bit += 1) {
      crc = crc & CRC_TOP_BIT ? ((crc << 1) ^ CRC_POLYNOMIAL) & CRC_INITIAL : (crc << 1) & CRC_INITIAL
    }
  }
  return crc
}

/** Split `id(2) length(2) value` records. Null when any record runs past the end. */
function readFields(payload: string): Map<string, string> | null {
  const fields = new Map<string, string>()
  let cursor = 0
  while (cursor < payload.length) {
    const header = payload.slice(cursor, cursor + HEADER_LENGTH)
    if (!/^\d{4}$/.test(header)) return null
    const length = Number(header.slice(2))
    const end = cursor + HEADER_LENGTH + length
    if (end > payload.length) return null
    fields.set(header.slice(0, 2), payload.slice(cursor + HEADER_LENGTH, end))
    cursor = end
  }
  return fields
}

function hasValidChecksum(payload: string): boolean {
  const crcStart = payload.length - CRC_LENGTH
  const expected = payload.slice(crcStart)
  if (!payload.slice(0, crcStart).endsWith(`${TAG.crc}04`) || !/^[0-9A-Fa-f]{4}$/.test(expected)) return false
  return crc16(payload.slice(0, crcStart)) === Number.parseInt(expected, 16)
}

function findScheme(fields: Map<string, string>): string {
  for (let id = MERCHANT_ACCOUNT_FIRST; id <= MERCHANT_ACCOUNT_LAST; id += 1) {
    const guid = readFields(fields.get(String(id)) ?? '')?.get(GUID_SUBTAG)?.toLowerCase()
    const known = guid && SCHEME_BY_GUID_PREFIX.find(([prefix]) => guid.startsWith(prefix))
    if (known) return known[1]
  }
  return GENERIC_SCHEME
}

function readAmount(value: string | undefined): number | null {
  if (!value || !/^\d+(\.\d+)?$/.test(value)) return null
  return Number(value)
}

/**
 * Read a merchant bank QR (EMVCo format: VietQR, PromptPay, PIX, QRIS...).
 * Null when the text is not one or its checksum does not match.
 * Field lengths are treated as characters, which holds for the ASCII these codes use in practice.
 */
export function parseEmvQr(text: string): BankQr | null {
  const payload = text.trim()
  if (!payload.startsWith(`${TAG.payloadFormat}02`) || !hasValidChecksum(payload)) return null

  const fields = readFields(payload)
  if (!fields) return null

  return {
    scheme: findScheme(fields),
    isDynamic: fields.get(TAG.initiationMethod) === DYNAMIC,
    currency: CURRENCY_BY_NUMBER[fields.get(TAG.currency) ?? ''] ?? null,
    amount: readAmount(fields.get(TAG.amount)),
    merchantName: fields.get(TAG.merchantName) ?? null,
    merchantCity: fields.get(TAG.merchantCity) ?? null,
    country: fields.get(TAG.country) ?? null,
  }
}
