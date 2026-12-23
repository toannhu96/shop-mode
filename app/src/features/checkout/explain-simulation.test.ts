import { describe, expect, test } from 'vitest'

import { explainSimulationError } from './explain-simulation'

describe('explainSimulationError', () => {
  test('explains a SOL amount too small for a new shop account', () => {
    expect(explainSimulationError({ InsufficientFundsForRent: { account_index: 1 } }, [])).toContain('too small')
  })

  test('explains a wallet with no SOL for the fee', () => {
    expect(explainSimulationError('AccountNotFound', null)).toBe('Not enough SOL to pay the network fee.')
    expect(explainSimulationError('InsufficientFundsForFee', null)).toBe('Not enough SOL to pay the network fee.')
  })

  test('explains a SOL transfer larger than the balance', () => {
    const logs = ['Program 11111111111111111111111111111111 invoke [1]', 'Transfer: insufficient lamports 100, need 500']
    expect(explainSimulationError({ InstructionError: [0, { Custom: 1 }] }, logs)).toBe(
      'Not enough SOL for this payment and its fee.',
    )
  })

  test('explains a token transfer larger than the token balance', () => {
    const logs = ['Program log: Instruction: TransferChecked', 'Program log: Error: insufficient funds']
    expect(explainSimulationError({ InstructionError: [1, { Custom: 1 }] }, logs)).toBe(
      'Your wallet does not hold enough of the token this till asks for.',
    )
  })

  test('falls back to a plain sentence for anything else', () => {
    expect(explainSimulationError({ InstructionError: [0, 'InvalidAccountData'] }, [])).toContain('would fail')
  })
})
