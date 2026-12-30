import { describe, expect, it } from 'vitest'
import { GRITTY_START_PACK, resolveCampaignRules } from './campaignRules'
import { createCharacterRecord } from './character'
import { applyCharacterProfile, emptyCharacterProfile, type CharacterProfileInput } from './characterProfile'
import { validateCharacterRecord } from './validate'

const profile: CharacterProfileInput = {
  name: 'Old Sage', ruleset: 'dnd-5e-2024', level: 2,
  choices: { speciesId: '', classId: 'class.wizard', subclassId: '', backgroundId: '' },
  custom: {}, details: emptyCharacterProfile(),
}

describe('Character profile persistence', () => {
  it('distinguishes an empty character from a legacy character at zero HP', () => {
    const rules = resolveCampaignRules(null)
    const created = applyCharacterProfile(profile, rules)
    expect(created.setup?.hpUnset).toBe(true)
    expect(validateCharacterRecord(created)).toEqual([])

    const legacy = createCharacterRecord({
      name: 'Old Sage', speciesId: 'species.elf', classId: 'class.wizard', backgroundId: 'background.sage',
      abilities: { str: 8, dex: 14, con: 12, int: 20, wis: 10, cha: 12 }, maxHp: 8, level: 2,
      subclassId: 'evoker',
    })
    const existing = {
      ...legacy, currentHp: 0,
      abilityOverrides: { wis: 17 },
      skills: [{ skillId: 'athletics', proficiency: 'expertise' as const, customBonus: 3 }],
      features: [{ id: 'custom-1', source: 'custom' as const, name: 'Haunted', description: '', usesRemaining: 2, maxUses: 3, recharge: 'long' as const }],
      spells: [{ spellId: 'fire-bolt', prepared: true }],
    }
    const saved = applyCharacterProfile({
      ...profile, name: 'Renamed Sage', choices: { ...profile.choices, subclassId: 'evoker' },
    }, rules, existing)
    expect(saved).toMatchObject({
      name: 'Renamed Sage', currentHp: 0, maxHp: 8, subclassId: 'evoker', abilities: existing.abilities,
      abilityOverrides: existing.abilityOverrides, skills: existing.skills, features: existing.features, spells: existing.spells,
    })
    expect(saved.setup).toBeUndefined()
    expect(validateCharacterRecord(saved)).toEqual([])
  })

  it('rejects new catalog choices outside the campaign and mismatched subclasses', () => {
    const gritty = resolveCampaignRules(GRITTY_START_PACK)
    expect(() => applyCharacterProfile({ ...profile, choices: { ...profile.choices, speciesId: 'species.orc' } }, gritty))
      .toThrow('Species is unavailable')
    expect(() => applyCharacterProfile({
      ...profile, level: 3, choices: { ...profile.choices, subclassId: 'subclass.fighter.1' },
    }, resolveCampaignRules(null))).toThrow('Choose a subclass for the selected class.')
  })
})
