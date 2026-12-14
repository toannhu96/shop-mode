import { AccountRole, address, createNoopSigner } from '@solana/kit'
import { MEMO_PROGRAM_ADDRESS } from '@solana-program/memo'
import { SYSTEM_PROGRAM_ADDRESS } from '@solana-program/system'
import { ASSOCIATED_TOKEN_PROGRAM_ADDRESS, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import { describe, expect, it } from 'vitest'

import { buildPaymentInstructions } from './build-payment-instructions'

const payer = createNoopSigner(address('9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin'))
const recipient = address('7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU')
const reference = address('Ref1111111111111111111111111111111111111111')
const usdcMint = address('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')

describe('buildPaymentInstructions', () => {
  it('pays SOL with a system transfer that carries the Solana Pay reference as a read-only key', async () => {
    const [transfer] = await buildPaymentInstructions({
      payer,
      recipient,
      amount: '0.5',
      token: { kind: 'sol' },
      references: [reference],
      memo: null,
    })

    expect(transfer.programAddress).toBe(SYSTEM_PROGRAM_ADDRESS)
    expect(transfer.accounts?.at(-1)).toEqual({ address: reference, role: AccountRole.READONLY })
  })

  it('puts the memo first so it is recorded before the transfer', async () => {
    const instructions = await buildPaymentInstructions({
      payer,
      recipient,
      amount: '0.5',
      token: { kind: 'sol' },
      references: [],
      memo: 'order 42',
    })

    expect(instructions.map((instruction) => instruction.programAddress)).toEqual([
      MEMO_PROGRAM_ADDRESS,
      SYSTEM_PROGRAM_ADDRESS,
    ])
  })

  it('pays an SPL token with transferChecked, creating the shop token account only if it is missing', async () => {
    const instructions = await buildPaymentInstructions({
      payer,
      recipient,
      amount: '12.5',
      token: { kind: 'spl', mint: usdcMint, decimals: 6 },
      references: [reference],
      memo: null,
    })

    expect(instructions.map((instruction) => instruction.programAddress)).toEqual([
      ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
      TOKEN_PROGRAM_ADDRESS,
    ])
    const transfer = instructions[1]
    expect(transfer.accounts?.at(-1)).toEqual({ address: reference, role: AccountRole.READONLY })
  })

  it('refuses an amount with more decimals than the token supports', async () => {
    await expect(
      buildPaymentInstructions({
        payer,
        recipient,
        amount: '0.0000001',
        token: { kind: 'spl', mint: usdcMint, decimals: 6 },
        references: [],
        memo: null,
      }),
    ).rejects.toThrow(/decimals/)
  })
})
