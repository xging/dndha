import { describe, expect, it } from 'vitest'
import {
  BASE_CAMPAIGN_PACK,
  buildCampaignPackAiPrompt,
  campaignPackFileName,
  diffCampaignPack,
  GRITTY_START_PACK,
  HEROIC_START_PACK,
  parseCampaignPackJson,
  perLevelHpGains,
  resolveCampaignRules,
  serializeCampaignPack,
  slugifyCampaignPackId,
  TEMPLATE_CAMPAIGN_PACK,
  validateCampaignPack,
  type CampaignRulesPack,
} from './campaignRules'

const CUSTOM_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'dark-north',
  name: 'Dark North',
  version: 2,
  base: 'dnd-5e-2024',
  creation: { startingLevel: 3, startingGold: 150 },
  progression: { maxLevel: 12, hpPerLevel: 'maximum' },
  content: {
    species: {
      disable: ['species.orc'],
      add: [
        {
          id: 'frostborn',
          name: 'Frostborn',
          size: 'Medium',
          speed: 30,
          languages: ['Common'],
          traits: [{ name: 'Cold Hardy', description: 'Resistance to cold damage.' }],
        },
      ],
    },
    classes: { disable: ['class.sorcerer'], override: { 'class.fighter': { hitDie: 12 } } },
    backgrounds: { disable: ['background.criminal'] },
  },
}

describe('validateCampaignPack', () => {
  it('accepts the base pack and round-trips through JSON', () => {
    const result = validateCampaignPack(JSON.parse(serializeCampaignPack(BASE_CAMPAIGN_PACK)) as unknown)
    expect(result.errors).toEqual([])
    expect(result.pack).toMatchObject({ id: 'base-5e-2024', base: 'dnd-5e-2024' })
  })

  it('accepts the template and built-in presets', () => {
    for (const pack of [TEMPLATE_CAMPAIGN_PACK, HEROIC_START_PACK, GRITTY_START_PACK, CUSTOM_PACK]) {
      const result = parseCampaignPackJson(serializeCampaignPack(pack))
      expect(result.errors, pack.id).toEqual([])
      expect(result.pack?.id).toBe(pack.id)
    }
  })

  it('reports path-scoped errors for several invalid fields at once', () => {
    const result = validateCampaignPack({
      formatVersion: 2,
      id: 'Bad ID!',
      name: '',
      version: 0,
      base: 'pathfinder-2e',
      creation: {
        startingLevel: 99,
        abilityMethods: ['point-buy', 'point-buy', 'dice'],
        standardArray: [15, 15, 12, 10, 8],
        pointBuy: { budget: -5, min: 16, max: 8 },
        startingGold: -10,
      },
      progression: { maxLevel: 0, hpPerLevel: 'rolled' },
      content: {
        species: { disable: ['species.orc', 'species.orc', 'unknown-species'] },
        classes: { override: { 'class.fighter': { hitDie: 7 }, nobody: { hitDie: 8 } } },
      },
    })
    expect(result.pack).toBeNull()
    const paths = result.errors.map((error) => error.path)
    expect(paths).toEqual(
      expect.arrayContaining([
        'formatVersion',
        'id',
        'name',
        'version',
        'base',
        'creation.startingLevel',
        'creation.abilityMethods[1]',
        'creation.abilityMethods[2]',
        'creation.standardArray',
        'creation.pointBuy.budget',
        'creation.pointBuy.max',
        'creation.startingGold',
        'progression.maxLevel',
        'progression.hpPerLevel',
        'content.species.disable[1]',
        'content.species.disable[2]',
        'content.classes.override.class.fighter.hitDie',
        'content.classes.override.nobody',
      ]),
    )
  })

  it('reports unpriced Point Buy scores even without a costs section', () => {
    const pack = { formatVersion: 1, id: 'wide', name: 'Wide', version: 1, base: 'dnd-5e-2024' }
    const widened = validateCampaignPack({ ...pack, creation: { pointBuy: { min: 7, max: 17 } } })
    expect(widened.pack).toBeNull()
    expect(widened.errors).toEqual(
      [7, 16, 17].map((score) => ({
        path: 'creation.pointBuy.costs',
        message: `Missing Point Buy cost for score ${score}.`,
      })),
    )
    expect(validateCampaignPack({ ...pack, creation: { pointBuy: { max: 14 } } }).errors).toEqual([])
  })

  it('rejects a custom species that duplicates a base species id', () => {
    const result = validateCampaignPack({
      ...CUSTOM_PACK,
      content: {
        species: {
          add: [
            {
              id: 'species.elf',
              name: 'High Elf',
              size: 'Medium',
              speed: 30,
              languages: ['Common'],
              traits: [],
            },
          ],
        },
      },
    })

    expect(result.pack).toBeNull()
    expect(result.errors).toEqual([
      { path: 'content.species.add[0].id', message: 'Species id "species.elf" is already used.' },
    ])
  })

  it('accepts a custom species with a choice of small or medium size', () => {
    const species = { id: 'folk', name: 'Folk', size: 'Small or Medium', speed: 30, languages: [], traits: [] }
    expect(validateCampaignPack({ ...BASE_CAMPAIGN_PACK, content: { species: { add: [species] } } }).errors).toEqual([])
  })

  it('rejects non-objects and broken JSON with a $ error', () => {
    expect(validateCampaignPack('nope').errors).toEqual([
      { path: '$', message: 'Expected a JSON object.' },
    ])
    const broken = parseCampaignPackJson('{not json')
    expect(broken.pack).toBeNull()
    expect(broken.errors[0]?.path).toBe('$')
    expect(broken.errors[0]?.message).toContain('Invalid JSON')
  })
})

describe('resolveCampaignRules', () => {
  it('falls back to base 5e 2024 defaults without a pack', () => {
    const rules = resolveCampaignRules(null)
    expect(rules.startingLevel).toBe(1)
    expect(rules.maxLevel).toBe(20)
    expect(rules.abilityCap).toBe(20)
    expect(rules.hpPerLevel).toBe('average')
    expect(rules.abilityMethods).toEqual(['standard-array', 'point-buy', 'manual'])
    expect(rules.standardArray).toEqual([15, 14, 13, 12, 10, 8])
    expect(rules.pointBuy).toMatchObject({ budget: 27, min: 8, max: 15 })
    expect(rules.pointBuy.costs[15]).toBe(9)
    expect(rules.startingGold).toBe(0)
    expect(rules.species.some((species) => species.id === 'species.orc')).toBe(true)
  })

  it('applies disables, adds, overrides and limits from a pack', () => {
    const rules = resolveCampaignRules(CUSTOM_PACK)
    expect(rules.startingLevel).toBe(3)
    expect(rules.startingGold).toBe(150)
    expect(rules.maxLevel).toBe(12)
    expect(rules.hpPerLevel).toBe('maximum')
    expect(rules.species.map((species) => species.id)).not.toContain('species.orc')
    expect(rules.species.map((species) => species.id)).toContain('frostborn')
    expect(rules.classes.map((cls) => cls.id)).not.toContain('class.sorcerer')
    expect(rules.classes.find((cls) => cls.id === 'class.fighter')?.hitDie).toBe(12)
    expect(rules.backgrounds.map((bg) => bg.id)).not.toContain('background.criminal')
  })

  it('merges custom Point Buy costs over the defaults', () => {
    const rules = resolveCampaignRules(HEROIC_START_PACK)
    expect(rules.pointBuy.budget).toBe(30)
    expect(rules.pointBuy.max).toBe(16)
    expect(rules.pointBuy.costs[16]).toBe(12)
    expect(rules.pointBuy.costs[15]).toBe(9)
  })
})

describe('perLevelHpGains', () => {
  it('returns empty gains for average mode and hit die gains for maximum mode', () => {
    expect(perLevelHpGains({ hitDie: 10, level: 3, mode: 'average' })).toEqual({})
    expect(perLevelHpGains({ hitDie: 10, level: 3, mode: 'maximum' })).toEqual({ 2: 10, 3: 10 })
    // Per-level gains are total HP gained, including the Constitution modifier.
    expect(perLevelHpGains({ hitDie: 10, level: 3, mode: 'maximum', conScore: 14 })).toEqual({
      2: 12,
      3: 12,
    })
  })
})

describe('diffCampaignPack', () => {
  it('reports no differences for the base pack', () => {
    expect(diffCampaignPack(BASE_CAMPAIGN_PACK)).toEqual(['No differences from base 5e 2024.'])
  })

  it('summarises every kind of difference', () => {
    const lines = diffCampaignPack(CUSTOM_PACK)
    expect(lines).toEqual(
      expect.arrayContaining([
        'Starting level: 3 (base 1)',
        'Starting gold: 150 gp (base 0 gp)',
        'Max level: 12 (base 20)',
        'HP per level after 1st: maximum (base average)',
        'Species disabled: species.orc',
        'Species added: frostborn (Frostborn)',
        'Class disabled: class.sorcerer',
        'Class override: class.fighter hit die d12 (base d10)',
        'Background disabled: background.criminal',
      ]),
    )
  })
})

describe('campaignPackFileName', () => {
  it('builds a stable download file name', () => {
    expect(campaignPackFileName(CUSTOM_PACK)).toBe('dark-north-campaign-rules.json')
  })
})

describe('slugifyCampaignPackId', () => {
  it('turns display names into slug ids', () => {
    expect(slugifyCampaignPackId('Dark North!')).toBe('dark-north')
    expect(slugifyCampaignPackId('  My   Table  ')).toBe('my-table')
    expect(slugifyCampaignPackId('heroic-start copy')).toBe('heroic-start-copy')
  })

  it('falls back for names without letters or digits', () => {
    expect(slugifyCampaignPackId('')).toBe('my-campaign')
    expect(slugifyCampaignPackId('!!!')).toBe('my-campaign')
  })
})

describe('buildCampaignPackAiPrompt', () => {
  it('describes the format, lists content ids and shows only-JSON instruction', () => {
    const prompt = buildCampaignPackAiPrompt()
    expect(prompt).toContain('Reply with only the JSON pack')
    expect(prompt).toContain('"formatVersion": 1')
    expect(prompt).toContain('"base": "dnd-5e-2024"')
    expect(prompt).toContain('Available species ids:')
    expect(prompt).toContain('dragonborn')
    expect(prompt).toContain('Available class ids:')
    expect(prompt).toContain('barbarian')
    expect(prompt).toContain('Available background ids:')
    expect(prompt).toContain('acolyte')
    expect(prompt).toContain('"id": "my-campaign"')
  })

  it('embeds a valid example pack', () => {
    const prompt = buildCampaignPackAiPrompt()
    const marker = prompt.indexOf('Example of a complete valid pack:')
    const example = prompt.slice(prompt.indexOf('{', marker), prompt.lastIndexOf('}') + 1)
    expect(parseCampaignPackJson(example).errors).toEqual([])
  })
})
