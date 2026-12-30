import type { SpeciesDefinition } from '../../compendium/species'
import {
  BASE_CAMPAIGN_PACK,
  resolveCampaignRules,
  slugifyCampaignPackId,
  type CampaignAbilityMethod,
  type CampaignRulesPack,
  type HpPerLevelMode,
} from '../../domain/campaignRules'

export type AddedSpeciesDraft = {
  id: string
  name: string
  size: SpeciesDefinition['size']
  speed: string
  languages: string
  traits: { name: string; description: string }[]
}

/** Stringly-typed form state: an empty string means "not set", like omitting the JSON field. */
export type CampaignPackDraft = {
  id: string
  name: string
  version: string
  description: string
  startingLevel: string
  startingGold: string
  abilityMethods: CampaignAbilityMethod[]
  standardArray: string[]
  pointBuyBudget: string
  pointBuyMin: string
  pointBuyMax: string
  pointBuyCosts: Record<string, string>
  manualMin: string
  manualMax: string
  maxLevel: string
  abilityCap: string
  hpPerLevel: HpPerLevelMode
  disabledSpeciesIds: string[]
  disabledClassIds: string[]
  disabledBackgroundIds: string[]
  /** Class id → chosen hit die as text, '' keeps the base die. */
  classHitDice: Record<string, string>
  addedSpecies: AddedSpeciesDraft[]
}

export const blankAddedSpeciesDraft = (): AddedSpeciesDraft => {
  return { id: '', name: '', size: 'Medium', speed: '', languages: '', traits: [] }
}

/** Form prefilled with the effective (resolved) values of a pack. */
export const draftFromPack = (pack: CampaignRulesPack): CampaignPackDraft => {
  const resolved = resolveCampaignRules(pack)
  const pointBuyCosts: Record<string, string> = {}
  for (let score = resolved.pointBuy.min; score <= resolved.pointBuy.max; score += 1) {
    const cost = resolved.pointBuy.costs[score]
    if (cost !== undefined) pointBuyCosts[String(score)] = String(cost)
  }
  const classHitDice: Record<string, string> = {}
  for (const [classId, override] of Object.entries(pack.content?.classes?.override ?? {})) {
    if (override.hitDie) classHitDice[classId] = String(override.hitDie)
  }
  return {
    id: pack.id,
    name: pack.name,
    version: String(pack.version),
    description: pack.description ?? '',
    startingLevel: String(resolved.startingLevel),
    startingGold: String(resolved.startingGold),
    abilityMethods: [...resolved.abilityMethods],
    standardArray: resolved.standardArray.map(String),
    pointBuyBudget: String(resolved.pointBuy.budget),
    pointBuyMin: String(resolved.pointBuy.min),
    pointBuyMax: String(resolved.pointBuy.max),
    pointBuyCosts,
    manualMin: String(resolved.manual.min),
    manualMax: String(resolved.manual.max),
    maxLevel: String(resolved.maxLevel),
    abilityCap: String(resolved.abilityCap),
    hpPerLevel: resolved.hpPerLevel,
    disabledSpeciesIds: [...resolved.disabledSpeciesIds],
    disabledClassIds: [...resolved.disabledClassIds],
    disabledBackgroundIds: [...resolved.disabledBackgroundIds],
    classHitDice,
    addedSpecies: (pack.content?.species?.add ?? []).map((species) => ({
      id: species.id,
      name: species.name,
      size: species.size,
      speed: String(species.speed),
      languages: species.languages.join(', '),
      traits: species.traits.map((trait) => ({ ...trait })),
    })),
  }
}

export const createEmptyPackDraft = (): CampaignPackDraft => {
  return { ...draftFromPack(BASE_CAMPAIGN_PACK), id: '', name: '', description: '' }
}

/**
 * Draft for editing a pack in the dialog. Imported packs keep their id (save
 * updates them in place); built-in presets get a copy id so saving never
 * silently shadows the preset.
 */
export const draftForEditingPack = (pack: CampaignRulesPack, isCustom: boolean): CampaignPackDraft => {
  const draft = draftFromPack(pack)
  if (!isCustom) draft.id = slugifyCampaignPackId(`${pack.id} copy`)
  return draft
}

const parseOptionalInt = (raw: string): number | undefined => {
  const trimmed = raw.trim()
  return trimmed === '' ? undefined : Number(trimmed)
}

const isBlankAddedSpecies = (species: AddedSpeciesDraft): boolean => {
  return (
    species.id.trim() === '' &&
    species.name.trim() === '' &&
    species.speed.trim() === '' &&
    species.languages.trim() === '' &&
    species.traits.every((trait) => trait.name.trim() === '' && trait.description.trim() === '')
  )
}

export const buildCampaignPackFromDraft = (draft: CampaignPackDraft): CampaignRulesPack => {
  const pack: CampaignRulesPack = {
    formatVersion: 1,
    id: draft.id.trim() || slugifyCampaignPackId(draft.name),
    name: draft.name.trim(),
    version: parseOptionalInt(draft.version) ?? Number.NaN,
    base: 'dnd-5e-2024',
  }
  if (draft.description.trim()) pack.description = draft.description.trim()

  const creation: NonNullable<CampaignRulesPack['creation']> = {}
  const startingLevel = parseOptionalInt(draft.startingLevel)
  if (startingLevel !== undefined) creation.startingLevel = startingLevel
  const startingGold = parseOptionalInt(draft.startingGold)
  if (startingGold !== undefined) creation.startingGold = startingGold
  creation.abilityMethods = [...draft.abilityMethods]
  creation.standardArray = draft.standardArray.map((value) =>
    value.trim() === '' ? Number.NaN : Number(value),
  )
  const pointBuy: NonNullable<CampaignRulesPack['creation']>['pointBuy'] = {}
  const budget = parseOptionalInt(draft.pointBuyBudget)
  if (budget !== undefined) pointBuy.budget = budget
  const pointBuyMin = parseOptionalInt(draft.pointBuyMin)
  if (pointBuyMin !== undefined) pointBuy.min = pointBuyMin
  const pointBuyMax = parseOptionalInt(draft.pointBuyMax)
  if (pointBuyMax !== undefined) pointBuy.max = pointBuyMax
  const costs: Record<string, number> = {}
  for (const [score, raw] of Object.entries(draft.pointBuyCosts)) {
    const cost = parseOptionalInt(raw)
    if (cost !== undefined) costs[score] = cost
  }
  if (Object.keys(costs).length > 0) pointBuy.costs = costs
  if (Object.keys(pointBuy).length > 0) creation.pointBuy = pointBuy
  const manual: { min?: number; max?: number } = {}
  const manualMin = parseOptionalInt(draft.manualMin)
  if (manualMin !== undefined) manual.min = manualMin
  const manualMax = parseOptionalInt(draft.manualMax)
  if (manualMax !== undefined) manual.max = manualMax
  if (Object.keys(manual).length > 0) creation.manual = manual
  pack.creation = creation

  const progression: NonNullable<CampaignRulesPack['progression']> = {
    hpPerLevel: draft.hpPerLevel,
  }
  const maxLevel = parseOptionalInt(draft.maxLevel)
  if (maxLevel !== undefined) progression.maxLevel = maxLevel
  const abilityCap = parseOptionalInt(draft.abilityCap)
  if (abilityCap !== undefined) progression.abilityCap = abilityCap
  pack.progression = progression

  const override: Record<string, { hitDie: number }> = {}
  for (const [classId, raw] of Object.entries(draft.classHitDice)) {
    const hitDie = parseOptionalInt(raw)
    if (hitDie !== undefined) override[classId] = { hitDie }
  }
  const addedSpecies = draft.addedSpecies
    .filter((species) => !isBlankAddedSpecies(species))
    .map((species) => ({
      id: species.id.trim(),
      name: species.name.trim(),
      size: species.size,
      speed: parseOptionalInt(species.speed) ?? Number.NaN,
      languages: species.languages
        .split(',')
        .map((language) => language.trim())
        .filter(Boolean),
      traits: species.traits
        .filter((trait) => !(trait.name.trim() === '' && trait.description.trim() === ''))
        .map((trait) => ({ name: trait.name.trim(), description: trait.description })),
    }))
  const classes: NonNullable<CampaignRulesPack['content']>['classes'] = {}
  if (draft.disabledClassIds.length > 0) classes.disable = [...draft.disabledClassIds]
  if (Object.keys(override).length > 0) classes.override = override
  const content: NonNullable<CampaignRulesPack['content']> = {}
  if (draft.disabledSpeciesIds.length > 0 || addedSpecies.length > 0) {
    content.species = {
      ...(draft.disabledSpeciesIds.length > 0
        ? { disable: [...draft.disabledSpeciesIds] }
        : {}),
      ...(addedSpecies.length > 0 ? { add: addedSpecies } : {}),
    }
  }
  if (Object.keys(classes).length > 0) content.classes = classes
  if (draft.disabledBackgroundIds.length > 0) {
    content.backgrounds = { disable: [...draft.disabledBackgroundIds] }
  }
  if (Object.keys(content).length > 0) pack.content = content

  return pack
}
