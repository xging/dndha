import { describe, expect, it } from 'vitest'
import classes from '../compendium/dnd2024/classes.json'
import { createCharacterRecord } from './character'
import { availableCompactFeatures, compactAllowsOtherFeats, compactFeatCategory, compactSpellcasting, pactMagicSlots, updatePactMagic } from './compactProgression'

describe('compact class feature availability', () => {
  it('only includes unlocked class and selected subclass features without duplicates', () => {
    const levelTwo = availableCompactFeatures('class.barbarian', 2)
    const levelThree = availableCompactFeatures('class.barbarian', 3, 'subclass.barbarian.1')
    expect(levelTwo.some((feature) => feature.source === 'subclass')).toBe(false)
    expect(levelThree).toContainEqual({ id: 'subclass.barbarian.1.feature.1', level: 3, source: 'subclass' })
    expect(levelThree.some((feature) => feature.id === 'subclass.barbarian.1.feature.2')).toBe(false)
    expect(levelThree.some((feature) => feature.id.startsWith('subclass.barbarian.2.'))).toBe(false)
    for (const cls of classes) {
      for (let level = 1; level <= 20; level += 1) {
        const features = availableCompactFeatures(cls.id, level, level >= 3 ? cls.subclasses[0].id : undefined)
        expect(features.every((feature) => feature.level <= level)).toBe(true)
        expect(new Set(features.map((feature) => feature.id)).size).toBe(features.length)
      }
    }
  })

  it('rejects invalid levels and mismatched or premature subclasses', () => {
    expect(() => availableCompactFeatures('class.barbarian', 0)).toThrow()
    expect(() => availableCompactFeatures('class.barbarian', 2, 'subclass.barbarian.1')).toThrow()
    expect(() => availableCompactFeatures('class.barbarian', 3, 'subclass.wizard.1')).toThrow()
    expect(() => availableCompactFeatures('missing', 1)).toThrow()
  })

  it('uses class spell-slot data, including separate pact slots', () => {
    expect(compactSpellcasting('class.paladin', 1)?.slots.slice(0, 2)).toEqual([2, 0])
    expect(compactSpellcasting('class.wizard', 3)?.slots.slice(0, 2)).toEqual([4, 2])
    expect(compactSpellcasting('class.warlock', 5)).toMatchObject({ slots: [2], pactSlotLevel: 3 })
    expect(compactSpellcasting('class.fighter', 1)).toBeUndefined()
  })

  it('distinguishes recommended feat categories from other options allowed by progression', () => {
    expect(compactFeatCategory('class.fighter', 4)).toBe('universal')
    expect(compactAllowsOtherFeats('class.fighter', 4)).toBe(true)
    expect(compactAllowsOtherFeats('class.fighter', 5)).toBe(false)
  })

  it('retains existing pact expenditure and manual settings independently of ordinary slots', () => {
    const hero = createCharacterRecord({
      name: 'Iris', classId: 'class.warlock', speciesId: 'species.elf', backgroundId: 'background.sage',
      level: 5, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 }, maxHp: 20,
    })
    const legacy = { ...hero, spellSlotOverrides: { '0': 1 } }
    expect(pactMagicSlots(legacy)).toEqual({ level: 3, capacity: 2, spent: 1 })
    const configured = updatePactMagic(legacy, (state) => ({ ...state, capacityOverride: 4, slotLevelOverride: 4 }))
    const withOrdinary = { ...configured, spellSlotCapacity: [1], spellSlotOverrides: { '0': 1 } }
    expect(pactMagicSlots(withOrdinary)).toEqual({ level: 4, capacity: 4, spent: 1 })
    expect(pactMagicSlots({ ...withOrdinary, level: 6 })).toEqual({ level: 4, capacity: 4, spent: 1 })
    expect(withOrdinary.spellSlotOverrides).toEqual({ '0': 1 })
  })
})
