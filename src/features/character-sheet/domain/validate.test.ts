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

  it('rejects a negative custom item weight and accepts records without one', () => {
    const record = createCharacterRecord({
      name: 'Aria',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 8,
    })
    const item = {
      id: 'item-1',
      catalogItemId: null,
      customName: 'Moonblade',
      description: null,
      quantity: 1,
      slotIndex: 0,
    }
    expect(validateCharacterRecord({ ...record, inventory: [item] })).toEqual([])
    expect(
      validateCharacterRecord({ ...record, inventory: [{ ...item, customWeight: 2.5 }] }),
    ).toEqual([])
    expect(
      validateCharacterRecord({ ...record, inventory: [{ ...item, customWeight: -1 }] }),
    ).toEqual(['negative-value'])
  })

  it('applies a campaign maxLevel only when limits are provided', () => {
    const record = createCharacterRecord({
      name: 'Veteran',
      speciesId: 'elf',
      classId: 'fighter',
      backgroundId: 'soldier',
      level: 11,
      abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 },
      maxHp: 90,
    })
    expect(validateCharacterRecord(record)).toEqual([])
    expect(validateCharacterRecord(record, { maxLevel: 10 })).toContain('level-out-of-range')
    expect(validateCharacterRecord(record, { maxLevel: 12 })).toEqual([])
  })

  it('keeps campaign origin fields on created records and leaves legacy records untouched', () => {
    const record = createCharacterRecord({
      name: 'Kaelen',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 8,
      campaignId: 'dark-north',
      campaignName: 'Dark North',
      campaignVersion: 2,
    })
    expect(record).toMatchObject({
      campaignId: 'dark-north',
      campaignName: 'Dark North',
      campaignVersion: 2,
    })
    const legacy = createCharacterRecord({
      name: 'Old',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 8,
    })
    expect(legacy.campaignId).toBeUndefined()
    expect(validateCharacterRecord(legacy)).toEqual([])
  })
})
