import { describe, expect, it } from 'vitest'
import { createEmptySelection } from './dice'
import { calculateTotal, normalizeEngineResults, selectionToEngineRollObjects } from './roll'

describe('dice roll conversion', () => {
  it('creates engine roll objects for mixed dice', () => {
    const selection = { ...createEmptySelection(), d6: 2, d8: 3, d20: 1 }

    expect(selectionToEngineRollObjects(selection)).toEqual([
      { qty: 2, sides: 6 },
      { qty: 3, sides: 8 },
      { qty: 1, sides: 20 },
    ])
  })

  it('normalizes D100 and calculates the engine result total', () => {
    const results = normalizeEngineResults([
      { rolls: [{ sides: 100, value: 73 }, { sides: 20, value: 15 }] },
    ])

    expect(results).toEqual([
      { type: 'd100', value: 73 },
      { type: 'd20', value: 15 },
    ])
    expect(calculateTotal(results)).toBe(88)
  })
})
