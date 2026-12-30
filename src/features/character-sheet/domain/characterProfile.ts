import { getBackground, getClass, getSpecies, getSubclass, getSubclassesForClass } from '../compendium'
import { BASE_CAMPAIGN_PACK, type ResolvedCampaignRules } from './campaignRules'
import { ABILITY_IDS, createCharacterRecord, type AbilityId, type CharacterProfile, type CharacterRecord, type RulesetId } from './character'
import { grantCompactFeatures } from './compactProgression'

export const PROFILE_TEXT_FIELDS = [
  ['alignment', 'Alignment'],
  ['age', 'Age'],
  ['gender', 'Gender'],
  ['height', 'Height'],
  ['weight', 'Weight'],
] as const

export const PROFILE_CATALOG_FIELDS = [
  ['speciesId', 'Species'],
  ['classId', 'Class'],
  ['subclassId', 'Subclass'],
  ['backgroundId', 'Background'],
] as const

export type ProfileCatalogField = (typeof PROFILE_CATALOG_FIELDS)[number][0]
export type CharacterProfileInput = {
  name: string
  ruleset: RulesetId
  level: number
  choices: Record<ProfileCatalogField, string>
  custom: Partial<Record<ProfileCatalogField, string>>
  details: CharacterProfile
  automationMode?: CharacterRecord['automationMode']
}

export const emptyCharacterProfile = (): CharacterProfile => {
  return { alignment: '', age: '', gender: '', height: '', weight: '', languages: [] }
}

export const initialProfileLevel = (ruleset: RulesetId, rules: ResolvedCampaignRules) => {
  return ruleset === 'free' ? 1 : rules.startingLevel
}

export const profileLevelCap = (ruleset: RulesetId, rules: ResolvedCampaignRules, existing?: CharacterRecord) => {
  return ruleset === 'free' ? undefined : Math.max(rules.maxLevel, existing?.level ?? 1)
}

export const profileOptions = (field: ProfileCatalogField, classId: string, rules: ResolvedCampaignRules) => {
  switch (field) {
    case 'speciesId': return rules.species
    case 'classId': return rules.classes
    case 'subclassId': return getSubclassesForClass(classId)
    case 'backgroundId': return rules.backgrounds
  }
}

export const subclassAvailable = (classId: string, level: number): boolean => {
  return getSubclassesForClass(classId).some((subclass) => level >= subclass.selectionLevel)
}

export const profileLabel = (character: CharacterRecord, field: ProfileCatalogField): string => {
  const lookups = { speciesId: getSpecies, classId: getClass, subclassId: getSubclass, backgroundId: getBackground }
  const id = character[field] ?? ''
  return character.free?.customProfile[field] || character.free?.profileLabels?.[field] || lookups[field](id)?.name || id
}

export const isAbilityAssigned = (character: CharacterRecord, ability: AbilityId) => {
  return !character.setup?.unassignedAbilities.includes(ability)
}

export const hasConfiguredHp = (character: CharacterRecord) => {
  return !character.setup?.hpUnset
}

export const characterResources = (character: CharacterRecord) => {
  return character.ruleset === 'free' ? character.free?.resources ?? [] : character.resources ?? []
}

export const isSkillRecorded = (character: CharacterRecord, skillId: string) => {
  return !character.setup || (character.ruleset === 'free'
    ? character.free?.skillBonuses[skillId] !== undefined
    : character.skills.some((entry) => entry.skillId === skillId))
}

export const hasSavingThrowProficiency = (character: CharacterRecord, ability: AbilityId, classSaves: readonly AbilityId[] = []) => {
  return (character.savingThrowProficiencies ?? (character.setup ? [] : classSaves)).includes(ability)
}

export const applyCharacterProfile = (input: CharacterProfileInput, rules: ResolvedCampaignRules, existing?: CharacterRecord): CharacterRecord => {
  const { choices, custom, ruleset, level, details } = input
  const name = input.name.trim()
  const cap = profileLevelCap(ruleset, rules, existing)
  if (!name || !Number.isSafeInteger(level) || level < 1 || (cap !== undefined && level > cap)) {
    throw new Error('Enter a character name and a valid level.')
  }

  const preserveLegacySubclass = existing && existing.level === level && existing.classId === choices.classId &&
    (existing.subclassId ?? '') === choices.subclassId
  const canChooseSubclass = subclassAvailable(choices.classId, level)
  const subclassId = canChooseSubclass || preserveLegacySubclass ? choices.subclassId || null : null
  if (subclassId && getSubclass(subclassId)?.classId !== choices.classId && !preserveLegacySubclass) {
    throw new Error('Choose a subclass for the selected class.')
  }
  const fields = { name, speciesId: choices.speciesId, classId: choices.classId, backgroundId: choices.backgroundId, subclassId, level }
  for (const [field, label] of PROFILE_CATALOG_FIELDS) {
    const id = fields[field]
    if (id && id !== existing?.[field] && !profileOptions(field, choices.classId, rules).some((entry) => entry.id === id)) {
      throw new Error(`${label} is unavailable in this campaign.`)
    }
  }
  const character = existing ?? {
    ...createCharacterRecord({
      ...fields, ruleset, abilities: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, maxHp: 0,
      ...(ruleset === 'free' || rules.pack !== BASE_CAMPAIGN_PACK ? {
        campaignId: rules.pack.id, campaignName: rules.pack.name, campaignVersion: rules.pack.version,
      } : {}),
    }),
    setup: { unassignedAbilities: [...ABILITY_IDS], hpUnset: true },
  }

  const result: CharacterRecord = {
    ...character,
    ...fields,
    automationMode: input.automationMode ?? character.automationMode,
    profile: details,
    hitDiceUsed: Math.min(character.hitDiceUsed, level),
    ...(character.free && { free: {
      ...character.free,
      customProfile: Object.fromEntries(PROFILE_CATALOG_FIELDS.flatMap(([field]) => {
        const label = custom[field]?.trim()
        return label && !choices[field] && (field !== 'subclassId' || canChooseSubclass || !choices.classId) ? [[field, label]] : []
      })),
      profileLabels: Object.fromEntries(PROFILE_CATALOG_FIELDS.flatMap(([field]) => {
        const id = fields[field]
        if (!id) return []
        const option = profileOptions(field, choices.classId, rules).find((entry) => entry.id === id)
        const label = option?.name ?? (existing?.[field] === id ? profileLabel(existing, field) : id)
        return [[field, label]]
      })),
    } }),
  }
  return !existing && result.ruleset === 'dnd-5e-2024' && result.automationMode === 'automatic' && result.classId
    ? grantCompactFeatures(result) : result
};
