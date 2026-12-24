import { describe, expect, it } from 'vitest'
import { createCharacterRecord } from './character'
import { validateCharacterRecord } from './validate'

describe('validateCharacterRecord', () => {
  it('accepts a fresh valid character', () => {
    const record = createCharacterRecord({
      name: 'Aria',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 8,
    })
    expect(validateCharacterRecord(record)).toEqual([])
  })

  it('reports name, level, HP and currency problems', () => {
    const record = createCharacterRecord({
      name: '',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      level: 21,
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 8,
    })
    const broken = {
      ...record,
      currentHp: 99,
      currency: { ...record.currency, gp: -5 },
    }
    expect(validateCharacterRecord(broken)).toEqual(
      expect.arrayContaining(['name-required', 'level-out-of-range', 'hp-out-of-range', 'negative-value']),
    )
  })
})
