/** SPL Token's "insufficient funds" error code. */
const TOKEN_INSUFFICIENT_FUNDS = 1

const GENERIC = 'This payment would fail on the network, so Shop Mode did not send it to your wallet.'
const TOO_SMALL_FOR_NEW_ACCOUNT =
  'That amount of SOL is too small to send to this shop address. Ask the till for a Solana Pay code with a larger amount.'

/**
 * Turns the error of a failed transaction simulation into a sentence for the shopper. The payment is
 * simulated before the wallet is asked to sign, so nobody is asked to sign a transaction that the
 * network would reject.
 */
export function explainSimulationError(err: unknown, logs: readonly string[] | null | undefined): string {
  const text = JSON.stringify(err ?? null) ?? ''
  const allLogs = (logs ?? []).join('\n')

  if (text.includes('InsufficientFundsForRent')) return TOO_SMALL_FOR_NEW_ACCOUNT
  if (text.includes('InsufficientFundsForFee') || text.includes('AccountNotFound')) {
    return 'Not enough SOL to pay the network fee.'
  }
  if (/insufficient lamports/i.test(allLogs)) return 'Not enough SOL for this payment and its fee.'
  if (/insufficient funds/i.test(allLogs) || isCustomError(err, TOKEN_INSUFFICIENT_FUNDS)) {
    return 'Your wallet does not hold enough of the token this till asks for.'
  }
  if (text.includes('BlockhashNotFound')) return 'The network moved on before the payment was ready. Try again.'
  return GENERIC
}

function isCustomError(err: unknown, code: number): boolean {
  if (typeof err !== 'object' || err === null || !('InstructionError' in err)) return false
  const detail = (err as { InstructionError: unknown }).InstructionError
  if (!Array.isArray(detail)) return false
  const inner = detail[1] as unknown
  return typeof inner === 'object' && inner !== null && (inner as { Custom?: unknown }).Custom === code
}
