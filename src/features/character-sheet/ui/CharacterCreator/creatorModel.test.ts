import { describe, expect, it } from 'vitest'
import {
  BASE_CAMPAIGN_PACK,
  GRITTY_START_PACK,
  HEROIC_START_PACK,
  resolveCampaignRules,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import { createCharacterRecord } from '../../domain/character'
import {
  buildCharacterFromDraft,
  createInitialDraft,
  validateDraft,
} from './creatorModel'

describe('creatorModel with campaign rules', () => {
  it('builds a heroic-start character at level 3 with starting gold and pack origin', () => {
    const rules = resolveCampaignRules(HEROIC_START_PACK)
    const draft = createInitialDraft(undefined, rules)
    draft.name = 'Bryn'
    expect(validateDraft(draft, rules)).toEqual([])

    const record = buildCharacterFromDraft(draft, undefined, rules)
    // Fighter d10, CON 13 (+1): level 1 = 11 HP, levels 2–3 add 7 each (average)
    expect(record.level).toBe(3)
    expect(record.maxHp).toBe(25)
    expect(record.currentHp).toBe(25)
    expect(record.currency.gp).toBe(150)
    expect(record).toMatchObject({
      campaignId: 'heroic-start',
      campaignName: 'Heroic Start',
      campaignVersion: 1,
    })
  })

  it('records an origin for a modified pack that reuses the base id, but not for base rules', () => {
    const build = (pack: CampaignRulesPack) => {
      const rules = resolveCampaignRules(pack)
      const draft = createInitialDraft(undefined, rules)
      draft.name = 'Bryn'
      return buildCharacterFromDraft(draft, undefined, rules)
    }
    expect(build(BASE_CAMPAIGN_PACK).campaignId).toBeUndefined()
    expect(build(BASE_CAMPAIGN_PACK).campaignName).toBeUndefined()
    expect(build({ ...BASE_CAMPAIGN_PACK, creation: { startingGold: 50 } }).campaignId).toBe(
      BASE_CAMPAIGN_PACK.id,
    )
  })

  it('uses the maximum die per level when the pack says so', () => {
    const pack: CampaignRulesPack = {
      formatVersion: 1,
      id: 'max-hp',
      name: 'Max HP',
      version: 1,
      base: 'dnd-5e-2024',
      creation: { startingLevel: 3 },
      progression: { hpPerLevel: 'maximum' },
    }
    const rules = resolveCampaignRules(pack)
    const draft = createInitialDraft(undefined, rules)
    draft.name = 'Bryn'
    const record = buildCharacterFromDraft(draft, undefined, rules)
    // 11 + (10 + 1) + (10 + 1)
    expect(record.maxHp).toBe(33)
  })

  it('rejects a species disabled by the pack for new characters', () => {
    const rules = resolveCampaignRules(GRITTY_START_PACK)
    const draft = createInitialDraft(undefined, rules)
    draft.name = 'Bryn'
    draft.speciesId = 'orc'
    const issues = validateDraft(draft, rules)
    expect(issues.some((issue) => issue.step === 'species')).toBe(true)
  })

  it('grandfathers existing ability scores above a changed pack manual cap', () => {
    const existing = createCharacterRecord({
      name: 'Old Sage',
      speciesId: 'elf',
      classId: 'wizard',
      backgroundId: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 20, wis: 10, cha: 12 },
      maxHp: 8,
    })
    const rules = resolveCampaignRules(GRITTY_START_PACK)
    const draft = createInitialDraft(existing, rules)
    expect(draft.abilities.int).toBe(20)
    const withExisting = validateDraft(draft, rules, existing)
    expect(withExisting.some((issue) => issue.step === 'abilities')).toBe(false)
    const withoutExisting = validateDraft(draft, rules)
    expect(withoutExisting.some((issue) => issue.message.includes('Manual ability scores'))).toBe(true)
  })

  it('preserves expertise, custom bonuses, feature uses, custom features and level-up feats on edit', () => {
    const draft = createInitialDraft()
    draft.name = 'Mira'
    draft.speciesId = 'elf'
    draft.classId = 'wizard'
    draft.backgroundId = 'sage'
    const created = buildCharacterFromDraft(draft)

    const existing = {
      ...created,
      skills: created.skills.map((skill) =>
        skill.skillId === 'athletics'
          ? { ...skill, proficiency: 'expertise' as const, customBonus: 3 }
          : skill,
      ),
      features: [
        ...created.features.map((feature) =>
          feature.id === 'class-wizard-0'
            ? { ...feature, usesRemaining: 1, maxUses: 2, recharge: 'long' as const }
            : feature,
        ),
        {
          id: 'custom-1',
          source: 'custom' as const,
          name: 'Haunted',
          description: 'Something follows Mira.',
          usesRemaining: 2,
          maxUses: 3,
          recharge: 'long' as const,
        },
        {
          id: 'feat-lucky',
          source: 'feat' as const,
          name: 'Lucky',
          description: 'Luckier than most.',
          usesRemaining: null,
          maxUses: null,
          recharge: null,
        },
      ],
    }

    const rebuilt = buildCharacterFromDraft(createInitialDraft(existing), existing)
    expect(
      rebuilt.skills.find((skill) => skill.skillId === 'athletics'),
    ).toMatchObject({ proficiency: 'expertise', customBonus: 3 })
    expect(rebuilt.features.find((feature) => feature.id === 'class-wizard-0')).toMatchObject({
      usesRemaining: 1,
      maxUses: 2,
      recharge: 'long',
    })
    expect(rebuilt.features.map((feature) => feature.id)).toContain('custom-1')
    expect(rebuilt.features.map((feature) => feature.id)).toContain('feat-lucky')
  })
})
