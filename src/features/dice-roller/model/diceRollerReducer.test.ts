import { describe, expect, it } from 'vitest'
import { createInitialDiceRollerState, diceRollerReducer } from './diceRollerReducer'

describe('dice roller state', () => {
  it('blocks selection changes while rolling', () => {
    const rolling = diceRollerReducer(
      { ...createInitialDiceRollerState(), rollState: 'Rolling' },
      { type: 'add', dice: 'd20' },
    )

    expect(rolling.selection.d20).toBe(0)
  })

  it('completes and transitions to error', () => {
    const completed = diceRollerReducer(createInitialDiceRollerState(), {
      type: 'completed',
      results: [{ type: 'd20', value: 18 }],
    })

    expect(completed.rollState).toBe('Completed')
    expect(completed.results[0].value).toBe(18)

    const errored = diceRollerReducer(completed, { type: 'error', message: 'Engine failed' })
    expect(errored.rollState).toBe('Error')
  })

  it('resets results without changing the selection', () => {
    const completed = diceRollerReducer(
      { ...createInitialDiceRollerState(), selection: { ...createInitialDiceRollerState().selection, d6: 2 } },
      { type: 'completed', results: [{ type: 'd6', value: 5 }] },
    )

    const reset = diceRollerReducer(completed, { type: 'resetResults' })
    expect(reset.results).toEqual([])
    expect(reset.rollState).toBe('Idle')
    expect(reset.selection.d6).toBe(2)
  })
})
