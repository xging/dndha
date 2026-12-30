import { DEFAULT_POINT_BUY_COSTS, DEFAULT_STANDARD_ARRAY } from './campaignRulesTypes'
import type { CampaignRulesPack, HpPerLevelMode, ResolvedCampaignRules } from './campaignRulesTypes'
import { BACKGROUNDS } from '../compendium/backgrounds'
import { CLASSES } from '../compendium/classes'
import { SPECIES } from '../compendium/species'

export { DEFAULT_POINT_BUY_COSTS, DEFAULT_STANDARD_ARRAY } from './campaignRulesTypes'
export type {
  CampaignAbilityMethod,
  CampaignClassOverride,
  CampaignPointBuyRule,
  CampaignRulesPack,
  CampaignSpeciesContent,
  HpPerLevelMode,
  ResolvedCampaignRules,
} from './campaignRulesTypes'
export type { CampaignPackValidationError, CampaignPackValidationResult } from './campaignPackValidation'
export { CAMPAIGN_HIT_DIE_SIZES, parseCampaignPackJson, validateCampaignPack } from './campaignPackValidation'

export const BASE_CAMPAIGN_PACK_ID = 'base-5e-2024'

export const BASE_CAMPAIGN_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: BASE_CAMPAIGN_PACK_ID,
  name: 'Base 5e 2024',
  version: 1,
  description: 'Unmodified D&D 5e 2024 (SRD 5.2) rules. This is the default when no campaign pack is active.',
  base: 'dnd-5e-2024',
}

export const TEMPLATE_CAMPAIGN_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'my-campaign',
  name: 'My Campaign',
  version: 1,
  description:
    'Editable template. Change creation, progression and content values, then import this file back. Omit any field to keep the base 5e 2024 default.',
  base: 'dnd-5e-2024',
  creation: {
    startingLevel: 1,
    abilityMethods: ['standard-array', 'point-buy', 'manual'],
    standardArray: [...DEFAULT_STANDARD_ARRAY],
    pointBuy: {
      budget: 27,
      min: 8,
      max: 15,
      costs: { '8': 0, '9': 1, '10': 2, '11': 3, '12': 4, '13': 5, '14': 7, '15': 9 },
    },
    manual: { min: 3, max: 20 },
    startingGold: 0,
  },
  progression: {
    maxLevel: 20,
    abilityCap: 20,
    hpPerLevel: 'average',
  },
  content: {
    species: { disable: [], add: [] },
    classes: { disable: [], override: {} },
    backgrounds: { disable: [] },
  },
}

export const HEROIC_START_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'heroic-start',
  name: 'Heroic Start',
  version: 1,
  description: 'Level 3 heroes built with a richer Point Buy array and starting gold.',
  base: 'dnd-5e-2024',
  creation: {
    startingLevel: 3,
    abilityMethods: ['point-buy', 'standard-array'],
    pointBuy: {
      budget: 30,
      min: 8,
      max: 16,
      costs: { '16': 12 },
    },
    startingGold: 150,
  },
}

export const GRITTY_START_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'gritty-start',
  name: 'Gritty Start',
  version: 1,
  description: 'A leaner array, capped manual scores, a level 10 ceiling and no Orcs at the table.',
  base: 'dnd-5e-2024',
  creation: {
    startingLevel: 1,
    abilityMethods: ['standard-array', 'manual'],
    standardArray: [14, 13, 12, 11, 10, 9],
    manual: { min: 3, max: 18 },
    startingGold: 50,
  },
  progression: {
    maxLevel: 10,
  },
  content: {
    species: { disable: ['species.orc'] },
  },
}

export const BUILT_IN_CAMPAIGN_PACKS: readonly CampaignRulesPack[] = [
  BASE_CAMPAIGN_PACK,
  HEROIC_START_PACK,
  GRITTY_START_PACK,
]

export const resolveCampaignRules = (pack?: CampaignRulesPack | null): ResolvedCampaignRules => {
  const resolvedPack = pack ?? BASE_CAMPAIGN_PACK
  const creation = resolvedPack.creation ?? {}
  const progression = resolvedPack.progression ?? {}
  const content = resolvedPack.content ?? {}

  const pointBuyCosts: Record<number, number> = { ...DEFAULT_POINT_BUY_COSTS }
  if (creation.pointBuy?.costs) {
    for (const [rawScore, cost] of Object.entries(creation.pointBuy.costs)) {
      const score = Number(rawScore)
      if (Number.isInteger(score) && typeof cost === 'number') {
        pointBuyCosts[score] = cost
      }
    }
  }

  const disabledSpeciesIds = content.species?.disable ?? []
  const disabledClassIds = content.classes?.disable ?? []
  const disabledBackgroundIds = content.backgrounds?.disable ?? []
  const classOverrides = content.classes?.override ?? {}

  return {
    pack: resolvedPack,
    startingLevel: creation.startingLevel ?? 1,
    maxLevel: progression.maxLevel ?? 20,
    abilityCap: progression.abilityCap ?? 20,
    hpPerLevel: progression.hpPerLevel ?? 'average',
    abilityMethods: creation.abilityMethods ?? ['standard-array', 'point-buy', 'manual'],
    standardArray: creation.standardArray ? [...creation.standardArray] : [...DEFAULT_STANDARD_ARRAY],
    pointBuy: {
      budget: creation.pointBuy?.budget ?? 27,
      min: creation.pointBuy?.min ?? 8,
      max: creation.pointBuy?.max ?? 15,
      costs: pointBuyCosts,
    },
    manual: {
      min: creation.manual?.min ?? 3,
      max: creation.manual?.max ?? 20,
    },
    startingGold: creation.startingGold ?? 0,
    species: [
      ...SPECIES.filter((species) => !disabledSpeciesIds.includes(species.id)),
      ...(content.species?.add ?? []).map((species) => ({ ...species })),
    ],
    classes: CLASSES.filter((cls) => !disabledClassIds.includes(cls.id)).map((cls) => {
      const override = classOverrides[cls.id]
      return override?.hitDie ? { ...cls, hitDie: override.hitDie } : cls
    }),
    backgrounds: BACKGROUNDS.filter((bg) => !disabledBackgroundIds.includes(bg.id)),
    disabledSpeciesIds: [...disabledSpeciesIds],
    disabledClassIds: [...disabledClassIds],
    disabledBackgroundIds: [...disabledBackgroundIds],
  }
}

export const BASE_RESOLVED_RULES: ResolvedCampaignRules = resolveCampaignRules(BASE_CAMPAIGN_PACK)

/** HP gains for levels 2..level when the pack grants the maximum die instead of the average. */
export const perLevelHpGains = (input: {
  hitDie: number
  level: number
  mode: HpPerLevelMode
  conScore?: number
}): Record<number, number> => {
  if (input.mode !== 'maximum') return {}
  const conModifier = Math.floor(((input.conScore ?? 10) - 10) / 2)
  const gains: Record<number, number> = {}
  for (let level = 2; level <= input.level; level += 1) {
    gains[level] = input.hitDie + conModifier
  }
  return gains
}

export const serializeCampaignPack = (pack: CampaignRulesPack): string => {
  return `${JSON.stringify(pack, null, 2)}\n`
}

export const campaignPackFileName = (pack: CampaignRulesPack): string => {
  return `${pack.id}-campaign-rules.json`
}

export const isBuiltInPackId = (id: string): boolean => {
  return BUILT_IN_CAMPAIGN_PACKS.some((entry) => entry.id === id)
}

export const diffCampaignPack = (pack: CampaignRulesPack): string[] => {
  const resolved = resolveCampaignRules(pack)
  const base = BASE_RESOLVED_RULES
  const lines: string[] = []

  if (resolved.startingLevel !== base.startingLevel) {
    lines.push(`Starting level: ${resolved.startingLevel} (base ${base.startingLevel})`)
  }
  if (resolved.abilityMethods.join(',') !== base.abilityMethods.join(',')) {
    lines.push(
      `Ability methods: ${resolved.abilityMethods.join(', ')} (base ${base.abilityMethods.join(', ')})`,
    )
  }
  if (resolved.standardArray.join(',') !== base.standardArray.join(',')) {
    lines.push(
      `Standard Array: ${resolved.standardArray.join(', ')} (base ${base.standardArray.join(', ')})`,
    )
  }
  if (resolved.pointBuy.budget !== base.pointBuy.budget) {
    lines.push(`Point Buy budget: ${resolved.pointBuy.budget} (base ${base.pointBuy.budget})`)
  }
  if (resolved.pointBuy.min !== base.pointBuy.min || resolved.pointBuy.max !== base.pointBuy.max) {
    lines.push(
      `Point Buy scores: ${resolved.pointBuy.min}–${resolved.pointBuy.max} (base ${base.pointBuy.min}–${base.pointBuy.max})`,
    )
  }
  for (let score = 1; score <= 30; score += 1) {
    if (resolved.pointBuy.costs[score] !== base.pointBuy.costs[score]) {
      lines.push(
        `Point Buy cost for ${score}: ${resolved.pointBuy.costs[score] ?? '—'} (base ${base.pointBuy.costs[score] ?? '—'})`,
      )
    }
  }
  if (resolved.manual.min !== base.manual.min || resolved.manual.max !== base.manual.max) {
    lines.push(
      `Manual scores: ${resolved.manual.min}–${resolved.manual.max} (base ${base.manual.min}–${base.manual.max})`,
    )
  }
  if (resolved.startingGold !== base.startingGold) {
    lines.push(`Starting gold: ${resolved.startingGold} gp (base ${base.startingGold} gp)`)
  }
  if (resolved.maxLevel !== base.maxLevel) {
    lines.push(`Max level: ${resolved.maxLevel} (base ${base.maxLevel})`)
  }
  if (resolved.abilityCap !== base.abilityCap) {
    lines.push(`Ability cap: ${resolved.abilityCap} (base ${base.abilityCap})`)
  }
  if (resolved.hpPerLevel !== base.hpPerLevel) {
    lines.push(`HP per level after 1st: ${resolved.hpPerLevel} (base ${base.hpPerLevel})`)
  }
  for (const speciesId of resolved.disabledSpeciesIds) {
    lines.push(`Species disabled: ${speciesId}`)
  }
  for (const species of pack.content?.species?.add ?? []) {
    lines.push(`Species added: ${species.id} (${species.name})`)
  }
  for (const classId of resolved.disabledClassIds) {
    lines.push(`Class disabled: ${classId}`)
  }
  for (const [classId, override] of Object.entries(pack.content?.classes?.override ?? {})) {
    if (override.hitDie) {
      const baseClass = CLASSES.find((entry) => entry.id === classId)
      lines.push(
        `Class override: ${classId} hit die d${override.hitDie} (base d${baseClass?.hitDie ?? '?'})`,
      )
    }
  }
  for (const backgroundId of resolved.disabledBackgroundIds) {
    lines.push(`Background disabled: ${backgroundId}`)
  }

  return lines.length > 0 ? lines : ['No differences from base 5e 2024.']
}

/** Slug id for a pack being created from a display name, e.g. "Dark North!" → "dark-north". */
export const slugifyCampaignPackId = (name: string): string => {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'my-campaign'
}

/**
 * Ready-made prompt for an external AI chat: schema, valid ranges, every
 * content id the app knows, and a complete example. The app itself never
 * calls an AI; the answer still goes through import validation.
 */
export const buildCampaignPackAiPrompt = (): string => {
  const lines = [
    'You are helping a Dungeon Master create a campaign rules pack for a D&D 5e 2024 character app.',
    'Reply with only the JSON pack — no explanations, no Markdown fences.',
    '',
    'Required fields: "formatVersion": 1, "id" (slug like "dark-north"), "name", "version" (positive integer), "base": "dnd-5e-2024".',
    'Optional fields (omit any field to keep the base 5e 2024 default; include only what differs):',
    '- "description": string.',
    '- "creation": {"startingLevel": integer 1-20, "startingGold": integer 0-100000, "abilityMethods": array of "standard-array" | "point-buy" | "manual" (non-empty, no duplicates), "standardArray": 6 distinct integers 3-30, "pointBuy": {"budget": integer 0-500, "min": integer 1-30, "max": integer 1-30, "costs": {"8": 0, ...} — every score from min to max needs a cost}, "manual": {"min": integer 1-30, "max": integer 1-30}}.',
    '- "progression": {"maxLevel": integer 1-20, "abilityCap": integer 1-30, "hpPerLevel": "average" | "maximum"}. creation.startingLevel must not exceed progression.maxLevel.',
    '- "content": {"species": {"disable": [species ids], "add": [{"id", "name", "size": "Small" | "Medium" | "Large" | "Small or Medium", "speed": integer 0-120, "languages": [strings], "traits": [{"name", "description"}]}]}, "classes": {"disable": [class ids], "override": {"class.fighter": {"hitDie": 4 | 6 | 8 | 10 | 12 | 20}}}, "backgrounds": {"disable": [background ids]}}.',
    '',
    `Available species ids: ${SPECIES.map((species) => species.id).join(', ')}.`,
    `Available class ids: ${CLASSES.map((cls) => cls.id).join(', ')}.`,
    `Available background ids: ${BACKGROUNDS.map((background) => background.id).join(', ')}.`,
    'Do not invent ids. Added species ids must be new slugs that are not in the list above.',
    '',
    'Example of a complete valid pack:',
    serializeCampaignPack(TEMPLATE_CAMPAIGN_PACK).trim(),
    '',
    'Now create the pack I describe next. Keep only the fields that differ from base 5e 2024.',
  ]
  return `${lines.join('\n')}\n`
};
