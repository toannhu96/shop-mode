import { type Address, address } from '@solana/kit'

import type { PaymentToken } from './build-payment-instructions'

const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112'
const MAINNET_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const DEVNET_USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'

export interface PaymentTokenInfo {
  readonly symbol: string
  /** Mainnet mint whose CoinGecko price stands in for this token (devnet USDC is priced as USDC). */
  readonly priceMint: string
}

const KNOWN_SPL: Readonly<Record<string, PaymentTokenInfo>> = {
  [MAINNET_USDC_MINT]: { symbol: 'USDC', priceMint: MAINNET_USDC_MINT },
  [DEVNET_USDC_MINT]: { symbol: 'USDC', priceMint: MAINNET_USDC_MINT },
}

const shortMint = (mint: string) => `${mint.slice(0, 4)}…${mint.slice(-4)}`

/** What the till asked to be paid in: SOL when the QR names no token, per the Solana Pay spec. */
export function describePaymentToken(splToken: string | null): PaymentTokenInfo {
  if (splToken === null) return { symbol: 'SOL', priceMint: WRAPPED_SOL_MINT }
  // Any other SPL token is priced through CoinGecko's onchain data under its own mint.
  return KNOWN_SPL[splToken] ?? { symbol: shortMint(splToken), priceMint: splToken }
}

export const SOL_PAYMENT_TOKEN: PaymentToken = { kind: 'sol' }

export const splPaymentToken = (mint: string, decimals: number): PaymentToken => ({
  kind: 'spl',
  mint: address(mint) as Address,
  decimals,
})
