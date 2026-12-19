import { describe, expect, it } from 'vitest'
import {
  MAX_DICE_COUNT,
  SUPPORTED_DICE,
  addDie,
  clearSelection,
  createEmptySelection,
  getSelectedDiceCount,
  removeDie,
} from './dice'

describe('dice selection', () => {
  it('supports every dice type', () => {
    expect(SUPPORTED_DICE).toEqual(['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'])
  })

  it('adds and removes dice and clears the selection', () => {
    let selection = addDie(createEmptySelection(), 'd20')
    selection = addDie(selection, 'd20')
    selection = removeDie(selection, 'd20')

    expect(selection.d20).toBe(1)
    expect(clearSelection().d20).toBe(0)
  })

  it('limits the total selection', () => {
    let selection = createEmptySelection()
    for (let index = 0; index < MAX_DICE_COUNT + 5; index += 1) {
      selection = addDie(selection, 'd6')
    }

    expect(getSelectedDiceCount(selection)).toBe(MAX_DICE_COUNT)
  })
})
