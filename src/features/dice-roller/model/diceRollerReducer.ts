import { clearSelection, createEmptySelection, type DiceSelection, type DiceType } from '../domain/dice'
import type { DiceRollResult } from '../domain/roll'

export type RollState = 'Idle' | 'Initializing' | 'Rolling' | 'Completed' | 'Error'

export type DiceRollerState = {
  selection: DiceSelection
  rollState: RollState
  results: DiceRollResult[]
  errorMessage: string | null
}

export type DiceRollerAction =
  | { type: 'add'; dice: DiceType }
  | { type: 'remove'; dice: DiceType }
  | { type: 'clear' }
  | { type: 'initializing' }
  | { type: 'ready' }
  | { type: 'rolling' }
  | { type: 'completed'; results: DiceRollResult[] }
  | { type: 'resetResults' }
  | { type: 'error'; message: string }

export const createInitialDiceRollerState = (): DiceRollerState => {
  return {
    selection: createEmptySelection(),
    rollState: 'Idle',
    results: [],
    errorMessage: null,
  }
}

export const diceRollerReducer = (
  state: DiceRollerState,
  action: DiceRollerAction,
): DiceRollerState => {
  if (
    (action.type === 'add' || action.type === 'remove') &&
    (state.rollState === 'Initializing' || state.rollState === 'Rolling')
  ) {
    return state
  }

  switch (action.type) {
    case 'add':
      return {
        ...state,
        selection: addSelectionDie(state.selection, action.dice),
        errorMessage: state.rollState === 'Error' ? null : state.errorMessage,
      }
    case 'remove':
      return { ...state, selection: removeSelectionDie(state.selection, action.dice) }
    case 'clear':
      return {
        ...state,
        selection: clearSelection(),
        results: [],
        errorMessage: null,
      }
    case 'initializing':
      return { ...state, rollState: 'Initializing', errorMessage: null }
    case 'ready':
      return { ...state, rollState: state.results.length > 0 ? 'Completed' : 'Idle' }
    case 'rolling':
      return { ...state, rollState: 'Rolling', errorMessage: null }
    case 'completed':
      return { ...state, rollState: 'Completed', results: action.results, errorMessage: null }
    case 'resetResults':
      return {
        ...state,
        rollState: state.rollState === 'Completed' ? 'Idle' : state.rollState,
        results: [],
      }
    case 'error':
      return { ...state, rollState: 'Error', errorMessage: action.message }
  }
}

import { addDie, removeDie } from '../domain/dice'

const addSelectionDie = (selection: DiceSelection, dice: DiceType): DiceSelection => {
  return addDie(selection, dice)
}

const removeSelectionDie = (selection: DiceSelection, dice: DiceType): DiceSelection => {
  return removeDie(selection, dice)
}
