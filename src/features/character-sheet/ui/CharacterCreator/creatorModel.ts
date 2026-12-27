import {
  BACKGROUNDS,
  CLASSES,
  getBackground,
  getClass,
  getFeat,
  getSpecies,
  getSubclass,
  SKILLS,
  SPECIES,
  type SpeciesDefinition,
} from '../../compendium'
import {
  BASE_CAMPAIGN_PACK,
  perLevelHpGains,
  resolveCampaignRules,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import {
  ABILITY_IDS,
  createCharacterRecord,
  type AbilityId,
  type AbilityScores,
  type CharacterFeatureRecord,
  type CharacterRecord,
  type CharacterSkillRecord,
  type InventoryItemRecord,
} from '../../domain/character'
import { maxHpForLevel } from '../../rules/engine'

export const CREATOR_STEPS = [
  { id: 'profile', label: 'Profile' },
  { id: 'species', label: 'Species' },
  { id: 'class', label: 'Class' },
  { id: 'abilities', label: 'Abilities' },
  { id: 'skills', label: 'Skills' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'review', label: 'Review' },
] as const

export type CreatorStepId = (typeof CREATOR_STEPS)[number]['id']

export type AbilityMethod = 'standard-array' | 'point-buy' | 'manual'

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const
export const POINT_BUY_BUDGET = 27

const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
}

export function pointBuyCost(score: number, rules?: ResolvedCampaignRules | null): number {
  if (rules) return rules.pointBuy.costs[score] ?? Infinity
  return POINT_BUY_COSTS[score] ?? Infinity
}

export function totalPointBuySpent(
  abilities: AbilityScores,
  rules?: ResolvedCampaignRules | null,
): number {
  return ABILITY_IDS.reduce((sum, id) => sum + pointBuyCost(abilities[id], rules), 0)
}

export function rulesOrDefault(
  rules?: ResolvedCampaignRules | null,
): ResolvedCampaignRules {
  return rules ?? resolveCampaignRules(null)
}

/** Assigns a standard array to abilities in the classic priority order (STR, DEX, CON, WIS, INT, CHA). */
export function standardArrayAbilities(standardArray: readonly number[]): AbilityScores {
  const sorted = [...standardArray].sort((a, b) => b - a)
  return {
    str: sorted[0] ?? 15,
    dex: sorted[1] ?? 14,
    con: sorted[2] ?? 13,
    wis: sorted[3] ?? 12,
    int: sorted[4] ?? 10,
    cha: sorted[5] ?? 8,
  }
}

export function emptyAbilities(score: number): AbilityScores {
  return { str: score, dex: score, con: score, int: score, wis: score, cha: score }
}

export const STARTING_EQUIPMENT_PRESETS: Record<string, readonly string[]> = {
  barbarian: ['greatsword', 'handaxe', 'explorer-pack'],
  bard: ['rapier', 'leather-armor', 'dagger', 'explorer-pack'],
  cleric: ['scale-mail', 'shield', 'light-crossbow', 'explorer-pack'],
  druid: ['leather-armor', 'shield', 'quarterstaff', 'explorer-pack'],
  fighter: ['chain-mail', 'longsword', 'shield', 'explorer-pack'],
  monk: ['shortsword', 'explorer-pack'],
  paladin: ['chain-mail', 'longsword', 'shield', 'explorer-pack'],
  ranger: ['scale-mail', 'longbow', 'shortsword', 'explorer-pack'],
  rogue: ['leather-armor', 'rapier', 'dagger', 'thieves-tools', 'dungeoneers-pack'],
  sorcerer: ['light-crossbow', 'dagger', 'dungeoneers-pack'],
  warlock: ['leather-armor', 'light-crossbow', 'dagger', 'dungeoneers-pack'],
  wizard: ['quarterstaff', 'dagger', 'explorer-pack'],
}

export type CreatorDraft = {
  name: string
  portraitDataUrl: string | null
  appearance: string
  alignment: string
  backgroundId: string
  speciesId: string
  classId: string
  subclassId: string | null
  abilityMethod: AbilityMethod
  abilities: AbilityScores
  selectedClassSkillIds: string[]
  selectedEquipmentItemIds: string[]
}

export function createInitialDraft(
  existing?: CharacterRecord,
  rules?: ResolvedCampaignRules | null,
): CreatorDraft {
  const resolved = rulesOrDefault(rules)
  if (existing) {
    const existingBackground =
      resolved.backgrounds.find((bg) => bg.id === existing.backgroundId) ??
      getBackground(existing.backgroundId)
    const bgSkills = new Set(existingBackground?.skillIds ?? [])
    const classSkills = existing.skills
      .filter((s) => s.proficiency !== 'none' && !bgSkills.has(s.skillId))
      .map((s) => s.skillId)
    return {
      name: existing.name,
      portraitDataUrl: existing.portraitDataUrl,
      appearance: existing.notes.appearance,
      alignment: '',
      backgroundId: existing.backgroundId,
      speciesId: existing.speciesId,
      classId: existing.classId,
      subclassId: existing.subclassId,
      abilityMethod: 'manual',
      abilities: { ...existing.abilities },
      selectedClassSkillIds: classSkills,
      selectedEquipmentItemIds: existing.inventory
        .map((item) => item.catalogItemId)
        .filter((id): id is string => id !== null),
    }
  }

  const defaultClass = resolved.classes.find((cls) => cls.id === 'fighter') ?? resolved.classes[0] ?? CLASSES[0]
  const defaultBackground =
    resolved.backgrounds.find((bg) => bg.id === 'soldier') ?? resolved.backgrounds[0] ?? BACKGROUNDS[0]
  const defaultSpecies =
    resolved.species.find((species) => species.id === 'human') ?? resolved.species[0] ?? SPECIES[0]
  const abilityMethod: AbilityMethod = resolved.abilityMethods.includes('standard-array')
    ? 'standard-array'
    : (resolved.abilityMethods[0] ?? 'manual')
  const abilities =
    abilityMethod === 'point-buy'
      ? emptyAbilities(resolved.pointBuy.min)
      : standardArrayAbilities(resolved.standardArray)
  return {
    name: '',
    portraitDataUrl: null,
    appearance: '',
    alignment: '',
    backgroundId: defaultBackground.id,
    speciesId: defaultSpecies.id,
    classId: defaultClass.id,
    subclassId: null,
    abilityMethod,
    abilities,
    selectedClassSkillIds: [],
    selectedEquipmentItemIds: [...(STARTING_EQUIPMENT_PRESETS[defaultClass.id] ?? [])],
  }
}

export type DraftValidationIssue = {
  step: CreatorStepId
  message: string
}

export function validateDraft(
  draft: CreatorDraft,
  rules?: ResolvedCampaignRules | null,
  existing?: CharacterRecord,
): DraftValidationIssue[] {
  const resolved = rulesOrDefault(rules)
  const issues: DraftValidationIssue[] = []
  if (!draft.name.trim()) {
    issues.push({ step: 'profile', message: 'Character name is required.' })
  }
  // Existing characters keep their current choices even if a changed pack no longer offers them.
  const speciesOk =
    resolved.species.some((species) => species.id === draft.speciesId) ||
    existing?.speciesId === draft.speciesId
  if (!speciesOk) {
    issues.push({ step: 'species', message: 'Choose a valid species.' })
  }
  const cls =
    resolved.classes.find((entry) => entry.id === draft.classId) ?? getClass(draft.classId)
  const classOk = cls !== undefined || existing?.classId === draft.classId
  if (!classOk) {
    issues.push({ step: 'class', message: 'Choose a valid class.' })
  }

  if (!existing && !resolved.abilityMethods.includes(draft.abilityMethod)) {
    issues.push({
      step: 'abilities',
      message: `The ${draft.abilityMethod} method is not allowed by these campaign rules.`,
    })
  }

  if (draft.abilityMethod === 'standard-array') {
    const sortedValues = ABILITY_IDS.map((id) => draft.abilities[id]).sort((a, b) => b - a)
    const expected = [...resolved.standardArray].sort((a, b) => b - a)
    if (sortedValues.some((v, idx) => v !== expected[idx])) {
      issues.push({
        step: 'abilities',
        message: `Assign each Standard Array score (${expected.join(', ')}) once.`,
      })
    }
  } else if (draft.abilityMethod === 'point-buy') {
    const spent = totalPointBuySpent(draft.abilities, resolved)
    const outOfRange = ABILITY_IDS.some(
      (id) =>
        draft.abilities[id] < resolved.pointBuy.min || draft.abilities[id] > resolved.pointBuy.max,
    )
    if (!Number.isFinite(spent) || spent > resolved.pointBuy.budget || outOfRange) {
      issues.push({
        step: 'abilities',
        message: `Point Buy scores must be ${resolved.pointBuy.min}–${resolved.pointBuy.max} and cost at most ${resolved.pointBuy.budget} points.`,
      })
    }
  } else {
    for (const id of ABILITY_IDS) {
      const value = draft.abilities[id]
      const inRange =
        Number.isInteger(value) && value >= resolved.manual.min && value <= resolved.manual.max
      const grandfathered = existing !== undefined && existing.abilities[id] === value
      if (!inRange && !grandfathered) {
        issues.push({
          step: 'abilities',
          message: `Manual ability scores must be between ${resolved.manual.min} and ${resolved.manual.max}.`,
        })
        break
      }
    }
  }

  if (cls) {
    const allowed = new Set(cls.skillChoices.from)
    const validSelected = draft.selectedClassSkillIds.filter((id) => allowed.has(id))
    if (validSelected.length > cls.skillChoices.choose) {
      issues.push({
        step: 'skills',
        message: `Select at most ${cls.skillChoices.choose} class skills.`,
      })
    }
  }

  return issues
}

export function buildCharacterFromDraft(
  draft: CreatorDraft,
  existing?: CharacterRecord,
  rules?: ResolvedCampaignRules | null,
): CharacterRecord {
  const resolved = rulesOrDefault(rules)
  const cls =
    resolved.classes.find((entry) => entry.id === draft.classId) ??
    getClass(draft.classId) ??
    CLASSES[0]
  const fallbackSpecies: SpeciesDefinition = {
    id: draft.speciesId,
    name: draft.speciesId,
    size: 'Medium',
    speed: 30,
    languages: [],
    traits: [],
  }
  const species =
    resolved.species.find((entry) => entry.id === draft.speciesId) ??
    getSpecies(draft.speciesId) ??
    fallbackSpecies
  const background =
    resolved.backgrounds.find((entry) => entry.id === draft.backgroundId) ??
    getBackground(draft.backgroundId) ??
    BACKGROUNDS[0]
  const subclass = draft.subclassId ? getSubclass(draft.subclassId) : undefined

  const level = existing?.level ?? resolved.startingLevel
  const maxHp = maxHpForLevel({
    hitDie: cls.hitDie,
    conScore: draft.abilities.con,
    level,
    perLevelGains: perLevelHpGains({
      hitDie: cls.hitDie,
      level,
      mode: resolved.hpPerLevel,
      conScore: draft.abilities.con,
    }),
  })

  const proficientSkills = new Set<string>([
    ...background.skillIds,
    ...draft.selectedClassSkillIds,
  ])

  // Preserve expertise and hand-tuned bonuses when editing an existing character.
  const existingSkillById = new Map((existing?.skills ?? []).map((skill) => [skill.skillId, skill]))
  const skills: CharacterSkillRecord[] = SKILLS.map((skill) => {
    const previous = existingSkillById.get(skill.id)
    return {
      skillId: skill.id,
      proficiency: proficientSkills.has(skill.id)
        ? previous?.proficiency === 'expertise'
          ? 'expertise'
          : 'proficient'
        : 'none',
      customBonus: previous?.customBonus ?? 0,
    }
  })

  const generatedFeatures: CharacterFeatureRecord[] = [
    ...species.traits.map((trait, index) => ({
      id: `species-${species.id}-${index}`,
      source: 'species' as const,
      name: trait.name,
      description: trait.description,
      usesRemaining: null,
      maxUses: null,
      recharge: null,
    })),
    ...cls.features.map((feature, index) => ({
      id: `class-${cls.id}-${index}`,
      source: 'class' as const,
      name: feature.name,
      description: feature.description,
      usesRemaining: null,
      maxUses: null,
      recharge: null,
    })),
  ]

  if (subclass) {
    generatedFeatures.push({
      id: `subclass-${subclass.id}`,
      source: 'subclass',
      name: subclass.name,
      description: subclass.description,
      usesRemaining: null,
      maxUses: null,
      recharge: null,
    })
  }

  const originFeat = getFeat(background.originFeatId)
  if (originFeat) {
    generatedFeatures.push({
      id: `feat-${originFeat.id}`,
      source: 'feat',
      name: originFeat.name,
      description: originFeat.description,
      usesRemaining: null,
      maxUses: null,
      recharge: null,
    })
  }

  // Editing keeps feature uses/recharge and features the compendium cannot regenerate
  // (hand-made features and feats gained on level up); stale species/class features are dropped.
  let features = generatedFeatures
  if (existing) {
    const existingById = new Map(existing.features.map((feature) => [feature.id, feature]))
    const generatedIds = new Set(generatedFeatures.map((feature) => feature.id))
    const merged = generatedFeatures.map((feature) => {
      const previous = existingById.get(feature.id)
      return previous
        ? {
            ...feature,
            usesRemaining: previous.usesRemaining,
            maxUses: previous.maxUses,
            recharge: previous.recharge,
          }
        : feature
    })
    const oldOriginFeatId = getBackground(existing.backgroundId)?.originFeatId
    const extras = existing.features.filter((feature) => {
      if (generatedIds.has(feature.id)) return false
      if (feature.source === 'custom') return true
      if (feature.source === 'feat') {
        return !(
          existing.backgroundId !== draft.backgroundId &&
          oldOriginFeatId &&
          feature.id === `feat-${oldOriginFeatId}`
        )
      }
      return false
    })
    features = [...merged, ...extras]
  }

  const inventory: InventoryItemRecord[] = existing
    ? existing.inventory
    : draft.selectedEquipmentItemIds.map((catalogItemId, index) => ({
        id: `item-${index}-${catalogItemId}`,
        catalogItemId,
        customName: null,
        description: null,
        quantity: 1,
        slotIndex: index,
      }))

  if (existing) {
    return {
      ...existing,
      name: draft.name.trim(),
      portraitDataUrl: draft.portraitDataUrl,
      speciesId: draft.speciesId,
      classId: draft.classId,
      subclassId: draft.subclassId ?? null,
      backgroundId: draft.backgroundId,
      abilities: { ...draft.abilities },
      maxHp,
      currentHp: Math.min(existing.currentHp, maxHp),
      skills,
      features,
      notes: {
        ...existing.notes,
        appearance: draft.appearance,
      },
      updatedAt: Date.now(),
    }
  }

  const base = createCharacterRecord({
    name: draft.name.trim(),
    speciesId: draft.speciesId,
    classId: draft.classId,
    subclassId: draft.subclassId ?? null,
    backgroundId: draft.backgroundId,
    level: resolved.startingLevel,
    abilities: { ...draft.abilities },
    maxHp,
    portraitDataUrl: draft.portraitDataUrl,
    // Compared by reference: an imported pack that reuses the base id still needs its origin.
    ...(resolved.pack === BASE_CAMPAIGN_PACK
      ? {}
      : {
          campaignId: resolved.pack.id,
          campaignName: resolved.pack.name,
          campaignVersion: resolved.pack.version,
        }),
  })

  return {
    ...base,
    skills,
    features,
    inventory,
    currency: { ...base.currency, gp: resolved.startingGold },
    notes: {
      ...base.notes,
      appearance: draft.appearance,
    },
  }
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

export const ABILITY_LABELS: Record<AbilityId, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
}
