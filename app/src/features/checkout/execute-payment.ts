import {
  type Address,
  type Signature,
  type TransactionSendingSigner,
  address,
  appendTransactionMessageInstructions,
  assertIsTransactionMessageWithSingleSendingSigner,
  compileTransaction,
  createTransactionMessage,
  getBase58Decoder,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signAndSendTransactionMessageWithSigners,
} from '@solana/kit'
import { TOKEN_PROGRAM_ADDRESS, fetchMaybeMint, findAssociatedTokenPda } from '@solana-program/token'

import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'

import { type PaymentToken, buildPaymentInstructions } from './build-payment-instructions'
import { explainSimulationError } from './explain-simulation'
import { decimalToBaseUnits } from './payment-amount'
import { SOL_PAYMENT_TOKEN, splPaymentToken } from './payment-token'
import type { SolanaPayTransfer } from './parse-solana-pay'

/** Lamports kept back for the network fee (and the shop's token account rent, when it is missing). */
const FEE_HEADROOM_LAMPORTS = 3_000_000n
const CONFIRM_POLL_MS = 1_000
const CONFIRM_TIMEOUT_MS = 45_000

export class PaymentError extends Error {}

/** Read the till's token from the chain: SOL, or a classic SPL mint with its decimals. */
export async function loadPaymentToken(client: SolanaClient, splToken: string | null): Promise<PaymentToken> {
  if (splToken === null) return SOL_PAYMENT_TOKEN
  const mint = await fetchMaybeMint(client.rpc, address(splToken))
  if (!mint.exists) throw new PaymentError('The token this till asks for does not exist on this network.')
  if (mint.programAddress !== TOKEN_PROGRAM_ADDRESS) {
    throw new PaymentError('This till asks for a Token-2022 token, which Shop Mode cannot pay yet.')
  }
  return splPaymentToken(splToken, mint.data.decimals)
}

async function assertCanPay(client: SolanaClient, payer: Address, token: PaymentToken, amount: string) {
  const { value: lamports } = await client.rpc.getBalance(payer, { commitment: 'confirmed' }).send()
  const solNeeded = token.kind === 'sol' ? decimalToBaseUnits(amount, 9) : 0n
  if (lamports < solNeeded + FEE_HEADROOM_LAMPORTS) {
    throw new PaymentError(
      token.kind === 'sol' ? 'Not enough SOL for this payment and its fee.' : 'Not enough SOL to pay the network fee.',
    )
  }
  if (token.kind === 'sol') return

  const [source] = await findAssociatedTokenPda({ owner: payer, mint: token.mint, tokenProgram: TOKEN_PROGRAM_ADDRESS })
  const balance = await client.rpc
    .getTokenAccountBalance(source, { commitment: 'confirmed' })
    .send()
    .catch(() => null)
  if (!balance || BigInt(balance.value.amount) < decimalToBaseUnits(amount, token.decimals)) {
    throw new PaymentError('Your wallet does not hold enough of the token this till asks for.')
  }
}

async function waitForConfirmation(client: SolanaClient, signature: Signature): Promise<boolean> {
  const deadline = Date.now() + CONFIRM_TIMEOUT_MS
  while (Date.now() < deadline) {
    const { value } = await client.rpc.getSignatureStatuses([signature]).send()
    const status = value[0]
    if (status?.err) throw new PaymentError('The payment was sent but failed onchain.')
    if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') return true
    await new Promise((resolve) => setTimeout(resolve, CONFIRM_POLL_MS))
  }
  return false
}

export interface ExecutePaymentInput {
  readonly payer: Address
  readonly client: SolanaClient
  readonly getTransactionSigner: (address: Address, minContextSlot: bigint) => TransactionSendingSigner
  readonly request: SolanaPayTransfer
  readonly token: PaymentToken
  readonly amount: string
}

export interface PaymentResult {
  readonly signature: Signature
  /** False when the network had not confirmed it before we stopped waiting; it may still land. */
  readonly isConfirmed: boolean
}

/** Pay a Solana Pay transfer request: build it, have the wallet sign and send it over MWA, then confirm. */
export async function executePayment(input: ExecutePaymentInput): Promise<PaymentResult> {
  const { payer, client, getTransactionSigner, request, token, amount } = input
  await assertCanPay(client, payer, token, amount)

  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const signer = getTransactionSigner(payer, minContextSlot)
  const instructions = await buildPaymentInstructions({
    payer: signer,
    recipient: address(request.recipient),
    amount,
    token,
    references: request.references.map((reference) => address(reference)),
    memo: request.memo,
  })
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (draft) => setTransactionMessageFeePayerSigner(signer, draft),
    (draft) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, draft),
    (draft) => appendTransactionMessageInstructions(instructions, draft),
  )
  assertIsTransactionMessageWithSingleSendingSigner(message)

  // Run it on the network first, so the wallet is never asked to sign a payment that would fail.
  const simulation = await client.rpc
    .simulateTransaction(getBase64EncodedWireTransaction(compileTransaction(message)), {
      commitment: 'confirmed',
      encoding: 'base64',
      sigVerify: false,
    })
    .send()
  if (simulation.value.err) throw new PaymentError(explainSimulationError(simulation.value.err, simulation.value.logs))

  const signatureBytes = await signAndSendTransactionMessageWithSigners(message)
  const signature = getBase58Decoder().decode(signatureBytes) as Signature
  return { signature, isConfirmed: await waitForConfirmation(client, signature) }
}
