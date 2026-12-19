import { describe, expect, it } from 'vitest'
import { createEmptySelection } from '../domain/dice'
import { formatDiceSelection, getDiceBoxScale } from './diceRollerPresentation'

describe('formatDiceSelection', () => {
  it('formats selected dice in supported type order and omits zero quantities', () => {
    expect(formatDiceSelection({
      ...createEmptySelection(),
      d6: 2,
      d8: 1,
      d20: 1,
    })).toBe('2d6 + 1d8 + 1d20')
  })

  it('returns an empty string when no dice are selected', () => {
    expect(formatDiceSelection(createEmptySelection())).toBe('')
  })
})

describe('getDiceBoxScale', () => {
  it('uses a larger mobile scale for small rolls and steps down for larger sets', () => {
    const mobileArena = { width: 375, height: 500 }

    expect(getDiceBoxScale(mobileArena, 1)).toBe(8.5)
    expect(getDiceBoxScale(mobileArena, 6)).toBe(7.5)
    expect(getDiceBoxScale(mobileArena, 10)).toBe(6.5)
    expect(getDiceBoxScale(mobileArena, 20)).toBe(5.5)
  })

  it('accounts for narrow or short arenas and keeps desktop scale comfortable', () => {
    expect(getDiceBoxScale({ width: 320, height: 420 }, 2)).toBe(8)
    expect(getDiceBoxScale({ width: 375, height: 300 }, 2)).toBe(8)
    expect(getDiceBoxScale({ width: 1280, height: 800 }, 2)).toBe(5.5)
    expect(getDiceBoxScale({ width: 1280, height: 800 }, 20)).toBe(4.5)
    expect(getDiceBoxScale({ width: 100, height: 100 }, 0)).toBe(5)
  })
})
