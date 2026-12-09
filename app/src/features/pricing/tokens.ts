export interface DisplayToken {
  readonly symbol: string
  readonly mint: string
}

/** Tokens offered before a wallet is connected; holdings replace this list afterwards. */
export const DEFAULT_TOKENS: readonly DisplayToken[] = [
  { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112' },
  { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
]
