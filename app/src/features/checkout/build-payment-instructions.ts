import { AccountRole, type Address, type Instruction, type TransactionSigner } from '@solana/kit'
import { getAddMemoInstruction } from '@solana-program/memo'
import { getTransferSolInstruction } from '@solana-program/system'
import {
  TOKEN_PROGRAM_ADDRESS,
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstruction,
  getTransferCheckedInstruction,
} from '@solana-program/token'

import { decimalToBaseUnits } from './payment-amount'

const SOL_DECIMALS = 9

export type PaymentToken =
  { readonly kind: 'sol' } | { readonly kind: 'spl'; readonly mint: Address; readonly decimals: number }

export interface PaymentInstructionsInput {
  readonly payer: TransactionSigner
  readonly recipient: Address
  /** Whole-token decimal text, e.g. "0.25". */
  readonly amount: string
  readonly token: PaymentToken
  /** Solana Pay references: added as read-only keys so the shop can find this payment onchain. */
  readonly references: readonly Address[]
  readonly memo: string | null
}

function withReferences<T extends Instruction>(instruction: T, references: readonly Address[]): T {
  return {
    ...instruction,
    accounts: [
      ...(instruction.accounts ?? []),
      ...references.map((reference) => ({ address: reference, role: AccountRole.READONLY })),
    ],
  }
}

/** The instructions for a Solana Pay transfer request, following the spec's memo and reference rules. */
export async function buildPaymentInstructions(input: PaymentInstructionsInput): Promise<Instruction[]> {
  const { payer, recipient, amount, token, references, memo } = input
  const memoInstructions = memo ? [getAddMemoInstruction({ memo })] : []

  if (token.kind === 'sol') {
    const transfer = getTransferSolInstruction({
      source: payer,
      destination: recipient,
      amount: decimalToBaseUnits(amount, SOL_DECIMALS),
    })
    return [...memoInstructions, withReferences(transfer, references)]
  }

  const baseUnits = decimalToBaseUnits(amount, token.decimals)
  const tokenProgram = TOKEN_PROGRAM_ADDRESS
  const [[source], [destination]] = await Promise.all([
    findAssociatedTokenPda({ owner: payer.address, mint: token.mint, tokenProgram }),
    findAssociatedTokenPda({ owner: recipient, mint: token.mint, tokenProgram }),
  ])
  // Idempotent: a no-op when the shop already holds this token, which is the usual case.
  const createDestination = getCreateAssociatedTokenIdempotentInstruction({
    payer,
    ata: destination,
    owner: recipient,
    mint: token.mint,
    tokenProgram,
  })
  const transfer = getTransferCheckedInstruction({
    source,
    mint: token.mint,
    destination,
    authority: payer,
    amount: baseUnits,
    decimals: token.decimals,
  })
  return [...memoInstructions, createDestination, withReferences(transfer, references)]
}
