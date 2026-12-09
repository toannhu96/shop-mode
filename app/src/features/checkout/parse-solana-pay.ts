export interface SolanaPayTransfer {
  readonly kind: 'transfer'
  readonly recipient: string
  /** Decimal amount in whole tokens, kept as text to avoid float rounding. Null when the payer chooses. */
  readonly amount: string | null
  /** Mint of the token requested; null means native SOL. */
  readonly splToken: string | null
  readonly references: readonly string[]
  readonly label: string | null
  readonly message: string | null
  readonly memo: string | null
}

export interface SolanaPayTransactionRequest {
  readonly kind: 'transaction-request'
  readonly link: string
}

export type SolanaPayRequest = SolanaPayTransfer | SolanaPayTransactionRequest

const SCHEME = 'solana:'
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
/** Non-negative decimal, no exponent, at most 9 decimals (SOL's precision). */
const AMOUNT = /^\d+(\.\d{1,9})?$/

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

/** Query parsing by hand: React Native's URLSearchParams is not reliable across versions. */
function readQuery(query: string): Map<string, string[]> | null {
  const values = new Map<string, string[]>()
  for (const pair of query.split('&').filter(Boolean)) {
    const separator = pair.indexOf('=')
    const decodeFormValue = (text: string) => safeDecode(text.replace(/\+/g, ' '))
    const name = decodeFormValue(separator === -1 ? pair : pair.slice(0, separator))
    const value = decodeFormValue(separator === -1 ? '' : pair.slice(separator + 1))
    if (name === null || value === null) return null
    values.set(name, [...(values.get(name) ?? []), value])
  }
  return values
}

function parseTransactionRequest(rest: string): SolanaPayTransactionRequest | null {
  const link = safeDecode(rest)
  if (!link || !/^https:\/\/[^\s/@?#]+([/?#]|$)/.test(link)) return null
  return { kind: 'transaction-request', link }
}

function parseTransfer(rest: string): SolanaPayTransfer | null {
  const queryStart = rest.indexOf('?')
  const recipient = queryStart === -1 ? rest : rest.slice(0, queryStart)
  const query = readQuery(queryStart === -1 ? '' : rest.slice(queryStart + 1))
  if (!SOLANA_ADDRESS.test(recipient) || !query) return null

  const first = (name: string) => query.get(name)?.[0] ?? null
  const amount = first('amount')
  const splToken = first('spl-token')
  const references = query.get('reference') ?? []

  if (amount !== null && !AMOUNT.test(amount)) return null
  if (splToken !== null && !SOLANA_ADDRESS.test(splToken)) return null
  if (!references.every((reference) => SOLANA_ADDRESS.test(reference))) return null

  return {
    kind: 'transfer',
    recipient,
    amount,
    splToken,
    references,
    label: first('label'),
    message: first('message'),
    memo: first('memo'),
  }
}

/** Read the text of a scanned QR as a Solana Pay request, or null if it is not one. */
export function parseSolanaPay(text: string): SolanaPayRequest | null {
  const trimmed = text.trim()
  if (!trimmed.startsWith(SCHEME)) return null

  const rest = trimmed.slice(SCHEME.length)
  const looksLikeLink = /^https?(:|%3A)/i.test(rest)
  return looksLikeLink ? parseTransactionRequest(rest) : parseTransfer(rest)
}
