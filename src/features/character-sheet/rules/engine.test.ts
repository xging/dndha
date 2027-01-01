import { describe, expect, it } from 'vitest'
import { createCharacterRecord, type AbilityScores } from '../domain/character'
import {
  abilityModifier,
  freeAbilityModifier,
  applyDamage,
  applyHealing,
  applyLongRest,
  applyShortRest,
  armorClass,
  levelForExperience,
  maxHpForLevel,
  proficiencyBonus,
  savingThrowBonus,
  skillBonus,
  spellAttackBonus,
  spellSaveDc,
  spellSlotsForLevel,
} from './engine'

const abilities: AbilityScores = { str: 16, dex: 14, con: 13, int: 10, wis: 12, cha: 8 }

const makeCharacter = () => {
  return {
    ...createCharacterRecord({
      name: 'Test Hero',
      speciesId: 'human',
      classId: 'fighter',
      backgroundId: 'soldier',
      abilities,
      maxHp: 20,
    }),
    level: 5,
    currentHp: 5,
    tempHp: 4,
    hitDiceUsed: 3,
    features: [
      {
        id: 'second-wind',
        source: 'class' as const,
        name: 'Second Wind',
        description: '',
        usesRemaining: 0,
        maxUses: 1,
        recharge: 'short' as const,
      },
      {
        id: 'surge',
        source: 'class' as const,
        name: 'Action Surge',
        description: '',
        usesRemaining: 0,
        maxUses: 1,
        recharge: 'long' as const,
      },
    ],
  }
}

describe('Rules Engine (D&D 5e 2024)', () => {
  it('uses the D&D modifier table for every score from 1 to 30', () => {
    const expected = [-5, -4, -4, -3, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2,
      3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10]
    expected.forEach((modifier, index) => {
      expect(abilityModifier(index + 1)).toBe(modifier)
      expect(freeAbilityModifier(index + 1)).toBe(modifier)
    })
    expect(freeAbilityModifier(null)).toBeUndefined()
    expect(freeAbilityModifier(0)).toBeUndefined()
    expect(freeAbilityModifier(31)).toBeUndefined()
    expect(freeAbilityModifier(14, 0)).toBe(0)
    expect(freeAbilityModifier(31, 7)).toBe(7)
  })

  it('restores pact slots on a short rest only for automatic standard pact magic', () => {
    const warlock = {
      ...makeCharacter(), classId: 'class.warlock', automationMode: 'automatic' as const,
      spellSlotOverrides: { '0': 2 },
    }
    const rest = { hitDiceToSpend: 0, healingAmount: 0 }
    expect(applyShortRest(warlock, rest)).toMatchObject({ spellSlotOverrides: null, pactMagic: { spent: 0 } })
    expect(applyShortRest({ ...warlock, automationMode: 'manual' }, rest).spellSlotOverrides).toEqual({ '0': 2 })
    expect(applyShortRest({ ...warlock, spellSlotCapacity: [3], pactMagic: { spent: 2 } }, rest))
      .toMatchObject({ spellSlotOverrides: { '0': 2 }, pactMagic: { spent: 0 } })
    expect(applyShortRest({ ...warlock, classId: 'class.wizard' }, rest).spellSlotOverrides).toEqual({ '0': 2 })
  })

  it('calculates ability modifiers and proficiency bonus', () => {
    expect(abilityModifier(1)).toBe(-5)
    expect(abilityModifier(10)).toBe(0)
    expect(abilityModifier(15)).toBe(2)
    expect(abilityModifier(20)).toBe(5)
    expect(proficiencyBonus(1)).toBe(2)
    expect(proficiencyBonus(5)).toBe(3)
    expect(proficiencyBonus(9)).toBe(4)
    expect(proficiencyBonus(17)).toBe(6)
  })

  it('calculates saving throws and skills, including expertise', () => {
    expect(savingThrowBonus({ score: 16, proficient: true, level: 5 })).toBe(6)
    expect(savingThrowBonus({ score: 16, proficient: false, level: 5 })).toBe(3)
    expect(skillBonus({ score: 14, proficiency: 'proficient', level: 5 })).toBe(5)
    expect(skillBonus({ score: 14, proficiency: 'expertise', level: 5 })).toBe(8)
    expect(skillBonus({ score: 14, proficiency: 'none', level: 5 })).toBe(2)
  })

  it('calculates AC with armor caps, shields and unarmored defense', () => {
    expect(armorClass({ dexScore: 14 })).toBe(12)
    expect(armorClass({ dexScore: 18, armor: { base: 16, maxDexBonus: 2 } })).toBe(18)
    expect(armorClass({ dexScore: 18, armor: { base: 12, maxDexBonus: null }, shieldBonus: 2 })).toBe(18)
  })

  it('calculates Max HP with average gains and custom rolls', () => {
    expect(maxHpForLevel({ hitDie: 10, conScore: 14, level: 1 })).toBe(12)
    expect(maxHpForLevel({ hitDie: 10, conScore: 14, level: 3 })).toBe(28)
    expect(maxHpForLevel({ hitDie: 10, conScore: 14, level: 3, perLevelGains: { 2: 12, 3: 4 } })).toBe(28)
  })

  it('calculates spell save DC and spell attack bonus', () => {
    expect(spellSaveDc({ castingAbilityScore: 16, level: 5 })).toBe(14)
    expect(spellAttackBonus({ castingAbilityScore: 16, level: 5 })).toBe(6)
  })

  it('provides spell slot tables for full, half, third, pact and none casters', () => {
    expect(spellSlotsForLevel(1, 'full')).toEqual([2])
    expect(spellSlotsForLevel(5, 'full')).toEqual([4, 3, 2])
    expect(spellSlotsForLevel(9, 'half')).toEqual([4, 3, 2])
    expect(spellSlotsForLevel(2, 'third')).toEqual([])
    expect(spellSlotsForLevel(3, 'pact')).toEqual([2])
    expect(spellSlotsForLevel(20, 'none')).toEqual([])
  })

  it('absorbs damage with Temporary HP before current HP, and clamps healing', () => {
    expect(applyDamage({ currentHp: 10, maxHp: 20, tempHp: 4 }, 7)).toEqual({
      currentHp: 7,
      maxHp: 20,
      tempHp: 0,
    })
    expect(applyHealing({ currentHp: 18, maxHp: 20, tempHp: 0 }, 10).currentHp).toBe(20)
  })

  it('applies Long Rest and Short Rest correctly', () => {
    const character = makeCharacter()
    const long = applyLongRest(character)
    expect(long.currentHp).toBe(long.maxHp)
    expect(long.tempHp).toBe(0)
    expect(long.hitDiceUsed).toBe(0) // D&D 5e 2024: Long Rest regains all spent Hit Dice
    expect(long.features[0].usesRemaining).toBe(1)
    expect(long.features[1].usesRemaining).toBe(1)
    expect(long.deathSavesSuccesses).toBe(0)

    const short = applyShortRest(character, { hitDiceToSpend: 2, healingAmount: 9 })
    expect(short.hitDiceUsed).toBe(5)
    expect(short.currentHp).toBe(14)
    expect(short.features[0].usesRemaining).toBe(1)
    expect(short.features[1].usesRemaining).toBe(0)
  })

  it('derives level from experience thresholds', () => {
    expect(levelForExperience(0)).toBe(1)
    expect(levelForExperience(299)).toBe(1)
    expect(levelForExperience(300)).toBe(2)
    expect(levelForExperience(355000)).toBe(20)
  })
})
