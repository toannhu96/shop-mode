import { type BankQr, parseEmvQr } from './parse-emv-qr'
import { type SolanaPayTransfer, parseSolanaPay } from './parse-solana-pay'

export type TillQr =
  | { readonly kind: 'transfer'; readonly request: SolanaPayTransfer }
  | { readonly kind: 'transaction-request'; readonly link: string }
  | { readonly kind: 'bank'; readonly bank: BankQr }
  | { readonly kind: 'unknown' }

/** Sort a QR scanned at the till into what checkout can do with it. */
export function classifyTillQr(text: string): TillQr {
  const solanaPay = parseSolanaPay(text)
  if (solanaPay?.kind === 'transfer') return { kind: 'transfer', request: solanaPay }
  if (solanaPay?.kind === 'transaction-request') return { kind: 'transaction-request', link: solanaPay.link }

  const bank = parseEmvQr(text)
  return bank ? { kind: 'bank', bank } : { kind: 'unknown' }
}
