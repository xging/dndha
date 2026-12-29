import { describe, expect, it } from 'vitest'
import { createCharacterRecord } from '../domain/character'
import { levelUpCharacter } from './levelUp'

const hero = createCharacterRecord({
  name: 'Rin', classId: 'fighter', speciesId: 'elf', backgroundId: 'soldier', level: 3,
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
      const next = levelUpCharacter({ ...hero, autoLevelAbilities, autoLevelHp, currentHp: 15 }, choices)
      expect(next.level).toBe(4)
      expect(next.abilities.str).toBe(autoLevelAbilities ? 14 : 12)
      expect(next.maxHp).toBe(autoLevelHp ? 35 : 24)
      expect(next.currentHp).toBe(autoLevelHp ? 26 : 15)
    },
  )

  it.each(['keen-mind', 'tough'])('retains %s while manual stats stay fixed', levelUpFeatId => {
    const next = levelUpCharacter({
      ...hero, autoLevelAbilities: false, autoLevelHp: false, abilityOverrides: { int: 12 },
    }, { ...choices, levelUpChoice: 'feat', levelUpFeatId })
    expect(next.features).toContainEqual(expect.objectContaining({ id: 'feat-' + levelUpFeatId }))
    expect(next.abilities).toEqual(hero.abilities)
    expect(next.abilityOverrides).toEqual({ int: 12 })
    expect(next.maxHp).toBe(hero.maxHp)
  })
})
