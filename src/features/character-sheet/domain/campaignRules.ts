import { BACKGROUNDS } from '../compendium/backgrounds'
import type { BackgroundDefinition } from '../compendium/backgrounds'
import { CLASSES } from '../compendium/classes'
import type { ClassDefinition } from '../compendium/classes'
import { SPECIES } from '../compendium/species'
import type { SpeciesDefinition } from '../compendium/species'

export type CampaignAbilityMethod = 'standard-array' | 'point-buy' | 'manual'

export type HpPerLevelMode = 'average' | 'maximum'

export type CampaignPointBuyRule = {
  budget?: number
  min?: number
  max?: number
  costs?: Record<string, number>
}

export type CampaignSpeciesContent = {
  disable?: string[]
  add?: SpeciesDefinition[]
}

export type CampaignClassOverride = {
  hitDie?: number
}

export type CampaignRulesPack = {
  formatVersion: 1
  id: string
  name: string
  version: number
  description?: string
  base: 'dnd-5e-2024'
  creation?: {
    startingLevel?: number
    abilityMethods?: CampaignAbilityMethod[]
    standardArray?: number[]
    pointBuy?: CampaignPointBuyRule
    manual?: { min?: number; max?: number }
    startingGold?: number
  }
  progression?: {
    maxLevel?: number
    abilityCap?: number
    hpPerLevel?: HpPerLevelMode
  }
  content?: {
    species?: CampaignSpeciesContent
    classes?: {
      disable?: string[]
      override?: Record<string, CampaignClassOverride>
    }
    backgrounds?: { disable?: string[] }
  }
}

export type ResolvedCampaignRules = {
  pack: CampaignRulesPack
  startingLevel: number
  maxLevel: number
  abilityCap: number
  hpPerLevel: HpPerLevelMode
  abilityMethods: CampaignAbilityMethod[]
  standardArray: number[]
  pointBuy: {
    budget: number
    min: number
    max: number
    costs: Record<number, number>
  }
  manual: { min: number; max: number }
  startingGold: number
  species: SpeciesDefinition[]
  classes: ClassDefinition[]
  backgrounds: BackgroundDefinition[]
  disabledSpeciesIds: string[]
  disabledClassIds: string[]
  disabledBackgroundIds: string[]
}

export const BASE_CAMPAIGN_PACK_ID = 'base-5e-2024'

export const DEFAULT_STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8]

export const DEFAULT_POINT_BUY_COSTS: Readonly<Record<number, number>> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
}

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

export type CampaignPackValidationError = {
  path: string
  message: string
}

export type CampaignPackValidationResult = {
  pack: CampaignRulesPack | null
  errors: CampaignPackValidationError[]
}

const ABILITY_METHODS: readonly CampaignAbilityMethod[] = ['standard-array', 'point-buy', 'manual']
export const CAMPAIGN_HIT_DIE_SIZES: readonly number[] = [4, 6, 8, 10, 12, 20]
const SPECIES_SIZES: readonly string[] = ['Small', 'Medium', 'Large', 'Small or Medium']
const PACK_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isIntInRange = (value: unknown, min: number, max: number): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

type ErrorCollector = {
  errors: CampaignPackValidationError[]
  add: (path: string, message: string) => void
}

const optionalInt = (
  collector: ErrorCollector,
  record: Record<string, unknown>,
  key: string,
  path: string,
  min: number,
  max: number,
): number | undefined => {
  const value = record[key]
  if (value === undefined) return undefined
  if (!isIntInRange(value, min, max)) {
    collector.add(path, `Expected an integer between ${min} and ${max}.`)
    return undefined
  }
  return value
}

const validateIdList = (
  collector: ErrorCollector,
  value: unknown,
  path: string,
  knownIds: ReadonlySet<string>,
  label: string,
): string[] | undefined => {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) {
    collector.add(path, `Expected an array of ${label} ids.`)
    return undefined
  }
  const ids: string[] = []
  value.forEach((entry, index) => {
    if (typeof entry !== 'string' || !knownIds.has(entry)) {
      collector.add(`${path}[${index}]`, `Unknown ${label} id "${String(entry)}".`)
      return
    }
    if (ids.includes(entry)) {
      collector.add(`${path}[${index}]`, `Duplicate ${label} id "${entry}".`)
      return
    }
    ids.push(entry)
  })
  return ids
}

const validateAddedSpecies = (
  collector: ErrorCollector,
  value: unknown,
  path: string,
  takenIds: ReadonlySet<string>,
): SpeciesDefinition[] | undefined => {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) {
    collector.add(path, 'Expected an array of species definitions.')
    return undefined
  }
  const species: SpeciesDefinition[] = []
  const seenIds = new Set<string>(takenIds)
  value.forEach((entry, index) => {
    const entryPath = `${path}[${index}]`
    if (!isRecord(entry)) {
      collector.add(entryPath, 'Expected a species object.')
      return
    }
    let valid = true
    const id = entry.id
    if (typeof id === 'string' && seenIds.has(id)) {
      collector.add(`${entryPath}.id`, `Species id "${id}" is already used.`)
      valid = false
    } else if (typeof id !== 'string' || !PACK_ID_PATTERN.test(id)) {
      collector.add(`${entryPath}.id`, 'Expected a slug id such as "frostborn".')
      valid = false
    }
    const name = entry.name
    if (typeof name !== 'string' || !name.trim()) {
      collector.add(`${entryPath}.name`, 'Expected a non-empty species name.')
      valid = false
    }
    const size = entry.size
    if (typeof size !== 'string' || !SPECIES_SIZES.includes(size)) {
      collector.add(`${entryPath}.size`, 'Expected "Small", "Medium", "Large" or "Small or Medium".')
      valid = false
    }
    const speed = entry.speed
    if (!isIntInRange(speed, 0, 120)) {
      collector.add(`${entryPath}.speed`, 'Expected an integer speed between 0 and 120.')
      valid = false
    }
    const languages = entry.languages
    if (!Array.isArray(languages) || languages.some((lang) => typeof lang !== 'string')) {
      collector.add(`${entryPath}.languages`, 'Expected an array of language names.')
      valid = false
    }
    const traits = entry.traits
    const validTraits: SpeciesDefinition['traits'] = []
    if (!Array.isArray(traits)) {
      collector.add(`${entryPath}.traits`, 'Expected an array of traits.')
      valid = false
    } else {
      traits.forEach((trait, traitIndex) => {
        if (
          !isRecord(trait) ||
          typeof trait.name !== 'string' ||
          !trait.name.trim() ||
          typeof trait.description !== 'string'
        ) {
          collector.add(
            `${entryPath}.traits[${traitIndex}]`,
            'Expected a trait with a name and a description.',
          )
          valid = false
          return
        }
        validTraits.push({ name: trait.name, description: trait.description })
      })
    }
    if (valid) {
      seenIds.add(id as string)
      species.push({
        id: id as string,
        name: (name as string).trim(),
        size: size as SpeciesDefinition['size'],
        speed: speed as number,
        languages: [...(languages as string[])],
        traits: validTraits,
      })
    }
  })
  return species
}

export const validateCampaignPack = (input: unknown): CampaignPackValidationResult => {
  const collector: ErrorCollector = {
    errors: [],
    add: (path, message) => collector.errors.push({ path, message }),
  }
  const { errors } = collector

  if (!isRecord(input)) {
    return { pack: null, errors: [{ path: '$', message: 'Expected a JSON object.' }] }
  }

  if (input.formatVersion !== 1) {
    collector.add('formatVersion', 'Expected 1.')
  }
  const id = input.id
  if (typeof id !== 'string' || !PACK_ID_PATTERN.test(id)) {
    collector.add('id', 'Expected a slug id such as "dark-north".')
  }
  const name = input.name
  if (typeof name !== 'string' || !name.trim()) {
    collector.add('name', 'Expected a non-empty pack name.')
  }
  if (!isIntInRange(input.version, 1, 100000)) {
    collector.add('version', 'Expected a positive integer version.')
  }
  if (input.base !== 'dnd-5e-2024') {
    collector.add('base', 'Expected "dnd-5e-2024".')
  }
  if (input.description !== undefined && typeof input.description !== 'string') {
    collector.add('description', 'Expected a string.')
  }

  let creation: CampaignRulesPack['creation']
  if (input.creation !== undefined) {
    if (!isRecord(input.creation)) {
      collector.add('creation', 'Expected an object.')
    } else {
      const raw = input.creation
      creation = {}
      const startingLevel = optionalInt(collector, raw, 'startingLevel', 'creation.startingLevel', 1, 20)
      if (startingLevel !== undefined) creation.startingLevel = startingLevel
      const startingGold = optionalInt(collector, raw, 'startingGold', 'creation.startingGold', 0, 100000)
      if (startingGold !== undefined) creation.startingGold = startingGold

      if (raw.abilityMethods !== undefined) {
        if (!Array.isArray(raw.abilityMethods) || raw.abilityMethods.length === 0) {
          collector.add('creation.abilityMethods', 'Expected a non-empty array of ability methods.')
        } else {
          const methods: CampaignAbilityMethod[] = []
          raw.abilityMethods.forEach((method, index) => {
            if (typeof method !== 'string' || !(ABILITY_METHODS as readonly string[]).includes(method)) {
              collector.add(`creation.abilityMethods[${index}]`, `Unknown ability method "${String(method)}".`)
              return
            }
            if (methods.includes(method as CampaignAbilityMethod)) {
              collector.add(`creation.abilityMethods[${index}]`, `Duplicate ability method "${method}".`)
              return
            }
            methods.push(method as CampaignAbilityMethod)
          })
          if (methods.length > 0) creation.abilityMethods = methods
        }
      }

      if (raw.standardArray !== undefined) {
        const values = raw.standardArray
        if (
          !Array.isArray(values) ||
          values.length !== 6 ||
          values.some((value) => !isIntInRange(value, 3, 30)) ||
          new Set(values).size !== values.length
        ) {
          collector.add(
            'creation.standardArray',
            'Expected 6 distinct integer scores between 3 and 30.',
          )
        } else {
          creation.standardArray = [...(values as number[])]
        }
      }

      if (raw.pointBuy !== undefined) {
        if (!isRecord(raw.pointBuy)) {
          collector.add('creation.pointBuy', 'Expected an object.')
        } else {
          const pointBuy: CampaignPointBuyRule = {}
          const budget = optionalInt(
            collector,
            raw.pointBuy,
            'budget',
            'creation.pointBuy.budget',
            0,
            500,
          )
          if (budget !== undefined) pointBuy.budget = budget
          const min = optionalInt(collector, raw.pointBuy, 'min', 'creation.pointBuy.min', 1, 30)
          if (min !== undefined) pointBuy.min = min
          const max = optionalInt(collector, raw.pointBuy, 'max', 'creation.pointBuy.max', 1, 30)
          if (max !== undefined) pointBuy.max = max
          if (min !== undefined && max !== undefined && min > max) {
            collector.add('creation.pointBuy.max', 'Point Buy max must not be below min.')
          }
          if (raw.pointBuy.costs !== undefined) {
            if (!isRecord(raw.pointBuy.costs)) {
              collector.add('creation.pointBuy.costs', 'Expected an object of score costs.')
            } else {
              const costs: Record<string, number> = {}
              for (const [rawScore, cost] of Object.entries(raw.pointBuy.costs)) {
                const score = Number(rawScore)
                if (!Number.isInteger(score) || score < 1 || score > 30) {
                  collector.add('creation.pointBuy.costs', `Invalid score key "${rawScore}".`)
                  continue
                }
                if (!isIntInRange(cost, 0, 500)) {
                  collector.add(`creation.pointBuy.costs.${rawScore}`, 'Expected a non-negative integer cost.')
                  continue
                }
                costs[String(score)] = cost
              }
              pointBuy.costs = costs
            }
          }
          // Checked even without a costs section: widening min/max alone leaves scores unpriced.
          const pricedScores: Record<string, number> = {
            ...DEFAULT_POINT_BUY_COSTS,
            ...pointBuy.costs,
          }
          for (let score = min ?? 8; score <= (max ?? 15); score += 1) {
            if (pricedScores[score] === undefined) {
              collector.add('creation.pointBuy.costs', `Missing Point Buy cost for score ${score}.`)
            }
          }
          creation.pointBuy = pointBuy
        }
      }

      if (raw.manual !== undefined) {
        if (!isRecord(raw.manual)) {
          collector.add('creation.manual', 'Expected an object.')
        } else {
          const manual: { min?: number; max?: number } = {}
          const min = optionalInt(collector, raw.manual, 'min', 'creation.manual.min', 1, 30)
          if (min !== undefined) manual.min = min
          const max = optionalInt(collector, raw.manual, 'max', 'creation.manual.max', 1, 30)
          if (max !== undefined) manual.max = max
          if (min !== undefined && max !== undefined && min > max) {
            collector.add('creation.manual.max', 'Manual max must not be below min.')
          }
          creation.manual = manual
        }
      }
    }
  }

  let progression: CampaignRulesPack['progression']
  if (input.progression !== undefined) {
    if (!isRecord(input.progression)) {
      collector.add('progression', 'Expected an object.')
    } else {
      progression = {}
      const maxLevel = optionalInt(collector, input.progression, 'maxLevel', 'progression.maxLevel', 1, 20)
      if (maxLevel !== undefined) progression.maxLevel = maxLevel
      const abilityCap = optionalInt(
        collector,
        input.progression,
        'abilityCap',
        'progression.abilityCap',
        1,
        30,
      )
      if (abilityCap !== undefined) progression.abilityCap = abilityCap
      if (input.progression.hpPerLevel !== undefined) {
        if (input.progression.hpPerLevel === 'average' || input.progression.hpPerLevel === 'maximum') {
          progression.hpPerLevel = input.progression.hpPerLevel
        } else {
          collector.add('progression.hpPerLevel', 'Expected "average" or "maximum".')
        }
      }
    }
  }

  if (
    creation?.startingLevel !== undefined &&
    progression?.maxLevel !== undefined &&
    creation.startingLevel > progression.maxLevel
  ) {
    collector.add('creation.startingLevel', 'Starting level must not exceed progression.maxLevel.')
  }

  let content: CampaignRulesPack['content']
  if (input.content !== undefined) {
    if (!isRecord(input.content)) {
      collector.add('content', 'Expected an object.')
    } else {
      content = {}
      if (input.content.species !== undefined) {
        if (!isRecord(input.content.species)) {
          collector.add('content.species', 'Expected an object.')
        } else {
          const species: CampaignSpeciesContent = {}
          const disable = validateIdList(
            collector,
            input.content.species.disable,
            'content.species.disable',
            new Set(SPECIES.map((entry) => entry.id)),
            'species',
          )
          if (disable !== undefined) species.disable = disable
          const add = validateAddedSpecies(
            collector,
            input.content.species.add,
            'content.species.add',
            new Set(SPECIES.map((entry) => entry.id)),
          )
          if (add !== undefined) species.add = add
          content.species = species
        }
      }
      if (input.content.classes !== undefined) {
        if (!isRecord(input.content.classes)) {
          collector.add('content.classes', 'Expected an object.')
        } else {
          const classes: NonNullable<CampaignRulesPack['content']>['classes'] = {}
          const disable = validateIdList(
            collector,
            input.content.classes.disable,
            'content.classes.disable',
            new Set(CLASSES.map((entry) => entry.id)),
            'class',
          )
          if (disable !== undefined) classes.disable = disable
          if (input.content.classes.override !== undefined) {
            if (!isRecord(input.content.classes.override)) {
              collector.add('content.classes.override', 'Expected an object keyed by class id.')
            } else {
              const override: Record<string, CampaignClassOverride> = {}
              const knownClassIds = new Map(CLASSES.map((entry) => [entry.id, entry]))
              for (const [classId, rawOverride] of Object.entries(input.content.classes.override)) {
                const path = `content.classes.override.${classId}`
                if (!knownClassIds.has(classId)) {
                  collector.add(path, `Unknown class id "${classId}".`)
                  continue
                }
                if (!isRecord(rawOverride)) {
                  collector.add(path, 'Expected an object.')
                  continue
                }
                const entry: CampaignClassOverride = {}
                if (rawOverride.hitDie !== undefined) {
                  if (!CAMPAIGN_HIT_DIE_SIZES.includes(rawOverride.hitDie as number)) {
                    collector.add(`${path}.hitDie`, 'Expected a standard die size: 4, 6, 8, 10, 12 or 20.')
                  } else {
                    entry.hitDie = rawOverride.hitDie as number
                  }
                }
                override[classId] = entry
              }
              classes.override = override
            }
          }
          content.classes = classes
        }
      }
      if (input.content.backgrounds !== undefined) {
        if (!isRecord(input.content.backgrounds)) {
          collector.add('content.backgrounds', 'Expected an object.')
        } else {
          const disable = validateIdList(
            collector,
            input.content.backgrounds.disable,
            'content.backgrounds.disable',
            new Set(BACKGROUNDS.map((entry) => entry.id)),
            'background',
          )
          content.backgrounds = disable !== undefined ? { disable } : {}
        }
      }
    }
  }

  if (errors.length > 0) {
    return { pack: null, errors }
  }

  const pack: CampaignRulesPack = {
    formatVersion: 1,
    id: id as string,
    name: (name as string).trim(),
    version: input.version as number,
    base: 'dnd-5e-2024',
  }
  if (typeof input.description === 'string' && input.description) {
    pack.description = input.description
  }
  if (creation) pack.creation = creation
  if (progression) pack.progression = progression
  if (content) pack.content = content
  return { pack, errors }
}

export const parseCampaignPackJson = (
  text: string,
): CampaignPackValidationResult => {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    return {
      pack: null,
      errors: [
        {
          path: '$',
          message: `Invalid JSON: ${error instanceof Error ? error.message : 'could not parse text'}`,
        },
      ],
    }
  }
  return validateCampaignPack(parsed)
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
