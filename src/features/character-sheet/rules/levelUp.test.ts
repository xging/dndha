import { describe, expect, it } from 'vitest'
import { CLASSES } from '../compendium/classes'
import { getSubclass } from '../compendium/compactLibrary'
import { createCharacterRecord } from '../domain/character'
import { availableCompactFeatures, grantCompactFeatures } from '../domain/compactProgression'
import { levelUpCharacter } from './levelUp'

const hero = createCharacterRecord({
  name: 'Rin', classId: 'class.fighter', speciesId: 'species.elf', backgroundId: 'background.soldier', level: 3,
  abilities: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 }, maxHp: 24,
})
const choices = {
  hitDie: 10, maximumHp: true, abilityCap: 20, levelUpChoice: 'asi',
  levelUpAsiA: 'str', levelUpAsiB: 'str', levelUpFeatId: '', levelUpSpellId: '',
} as const

describe('level-up rules', () => {
  it.each([[true, true], [false, true], [true, false], [false, false]])(
    'applies ability increases %s and HP increases %s independently',
    (autoLevelAbilities, autoLevelHp) => {
      const next = levelUpCharacter({ ...hero, automationMode: 'automatic', autoLevelAbilities, autoLevelHp, currentHp: 15 }, choices)
      expect(next.level).toBe(4)
      expect(next.abilities.str).toBe(autoLevelAbilities ? 14 : 12)
      expect(next.maxHp).toBe(autoLevelHp ? 35 : 24)
      expect(next.currentHp).toBe(autoLevelHp ? 26 : 15)
    },
  )

  it.each(['feat.origin.alert', 'feat.origin.tough'])('retains %s while manual stats stay fixed', levelUpFeatId => {
    const next = levelUpCharacter({
      ...hero, autoLevelAbilities: false, autoLevelHp: false, abilityOverrides: { int: 12 },
    }, { ...choices, levelUpChoice: 'feat', levelUpFeatId })
    expect(next.features).toContainEqual(expect.objectContaining({ id: levelUpFeatId }))
    expect(next.abilities).toEqual(hero.abilities)
    expect(next.abilityOverrides).toEqual({ int: 12 })
    expect(next.maxHp).toBe(hero.maxHp)
  })

  it('uses the class progression and preserves manual overrides', () => {
    const fighter = { ...hero, level: 5, automationMode: 'automatic' as const, abilityOverrides: { str: 12 } }
    const next = levelUpCharacter(fighter, choices)
    expect(next.abilities.str).toBe(14)
    expect(next.abilityOverrides.str).toBe(12)
    expect(next.features.some((feature) => feature.id === 'feature.class.fighter.level-6.1')).toBe(true)
    expect(new Set(next.features.map((feature) => feature.id)).size).toBe(next.features.length)
  })

  it('updates calculated HP while retaining a separately overridden maximum', () => {
    const fighter = {
      ...hero, automationMode: 'automatic' as const, maxHp: 30, maxHpOverride: 30,
      calculatedMaxHp: 24, currentHp: 20,
    }
    const next = levelUpCharacter(fighter, choices)
    expect(next).toMatchObject({ calculatedMaxHp: 35, maxHpOverride: 30, maxHp: 30, currentHp: 20 })
  })

  it('does not silently consume a feat choice already recorded on the sheet', () => {
    const feat = { id: 'feat.origin.alert', source: 'feat' as const, name: 'Alert', description: '',
      maxUses: null, usesRemaining: null, recharge: null }
    expect(() => levelUpCharacter({ ...hero, features: [feat] },
      { ...choices, levelUpChoice: 'feat', levelUpFeatId: feat.id })).toThrow('Feat is already on the character')
  })

  it('grants each class and selected subclass feature once through level 20', () => {
    for (const cls of CLASSES) {
      const subclass = getSubclass(cls.subclassIds[0])!
      let character = grantCompactFeatures({
        ...hero, classId: cls.id, level: 1, subclassId: null, features: [], automationMode: 'automatic',
      })
      while (character.level < 20) {
        character = levelUpCharacter(character, {
          ...choices,
          hitDie: cls.hitDie,
          levelUpSubclassId: character.level + 1 === subclass.selectionLevel ? subclass.id : '',
        })
        const available = availableCompactFeatures(cls.id, character.level, character.subclassId)
        const ids = character.features.map((feature) => feature.id)
        expect(ids).toHaveLength(available.length)
        expect(ids).toEqual(expect.arrayContaining(available.map((feature) => feature.id)))
        expect(new Set(ids).size).toBe(ids.length)
      }
    }
  })
})
