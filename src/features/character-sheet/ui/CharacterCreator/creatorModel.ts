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
} from '../../compendium'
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
export const MAX_PORTRAIT_BYTES = 2 * 1024 * 1024
export const ALLOWED_PORTRAIT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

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

export function pointBuyCost(score: number): number {
  return POINT_BUY_COSTS[score] ?? Infinity
}

export function totalPointBuySpent(abilities: AbilityScores): number {
  return ABILITY_IDS.reduce((sum, id) => sum + pointBuyCost(abilities[id]), 0)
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

export function createInitialDraft(existing?: CharacterRecord): CreatorDraft {
  if (existing) {
    const bgSkills = new Set(getBackground(existing.backgroundId)?.skillIds ?? [])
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

  const defaultClassId = CLASSES[4]?.id ?? CLASSES[0].id // Fighter
  return {
    name: '',
    portraitDataUrl: null,
    appearance: '',
    alignment: '',
    backgroundId: BACKGROUNDS[13]?.id ?? BACKGROUNDS[0].id, // Soldier
    speciesId: SPECIES[6]?.id ?? SPECIES[0].id, // Human
    classId: defaultClassId,
    subclassId: null,
    abilityMethod: 'standard-array',
    abilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
    selectedClassSkillIds: [],
    selectedEquipmentItemIds: [...(STARTING_EQUIPMENT_PRESETS[defaultClassId] ?? [])],
  }
}

export type DraftValidationIssue = {
  step: CreatorStepId
  message: string
}

export function validateDraft(draft: CreatorDraft): DraftValidationIssue[] {
  const issues: DraftValidationIssue[] = []
  if (!draft.name.trim()) {
    issues.push({ step: 'profile', message: 'Character name is required.' })
  }
  if (!getSpecies(draft.speciesId)) {
    issues.push({ step: 'species', message: 'Choose a valid species.' })
  }
  const cls = getClass(draft.classId)
  if (!cls) {
    issues.push({ step: 'class', message: 'Choose a valid class.' })
  }

  if (draft.abilityMethod === 'standard-array') {
    const sortedValues = ABILITY_IDS.map((id) => draft.abilities[id]).sort((a, b) => b - a)
    const expected = [...STANDARD_ARRAY].sort((a, b) => b - a)
    if (sortedValues.some((v, idx) => v !== expected[idx])) {
      issues.push({
        step: 'abilities',
        message: 'Assign each Standard Array score (15, 14, 13, 12, 10, 8) once.',
      })
    }
  } else if (draft.abilityMethod === 'point-buy') {
    const spent = totalPointBuySpent(draft.abilities)
    if (!Number.isFinite(spent) || spent > POINT_BUY_BUDGET) {
      issues.push({
        step: 'abilities',
        message: `Point Buy cannot exceed ${POINT_BUY_BUDGET} points (scores 8–15).`,
      })
    }
  } else {
    for (const id of ABILITY_IDS) {
      const value = draft.abilities[id]
      if (!Number.isInteger(value) || value < 3 || value > 20) {
        issues.push({ step: 'abilities', message: 'Manual ability scores must be between 3 and 20.' })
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
): CharacterRecord {
  const cls = getClass(draft.classId) ?? CLASSES[0]
  const species = getSpecies(draft.speciesId) ?? SPECIES[0]
  const background = getBackground(draft.backgroundId) ?? BACKGROUNDS[0]
  const subclass = draft.subclassId ? getSubclass(draft.subclassId) : undefined

  const level = existing?.level ?? 1
  const maxHp = maxHpForLevel({
    hitDie: cls.hitDie,
    conScore: draft.abilities.con,
    level,
  })

  const proficientSkills = new Set<string>([
    ...background.skillIds,
    ...draft.selectedClassSkillIds,
  ])

  const skills: CharacterSkillRecord[] = SKILLS.map((skill) => ({
    skillId: skill.id,
    proficiency: proficientSkills.has(skill.id) ? 'proficient' : 'none',
    customBonus: 0,
  }))

  const features: CharacterFeatureRecord[] = [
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
    features.push({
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
    features.push({
      id: `feat-${originFeat.id}`,
      source: 'feat',
      name: originFeat.name,
      description: originFeat.description,
      usesRemaining: null,
      maxUses: null,
      recharge: null,
    })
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
      speciesId: species.id,
      classId: cls.id,
      subclassId: subclass?.id ?? null,
      backgroundId: background.id,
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
    speciesId: species.id,
    classId: cls.id,
    subclassId: subclass?.id ?? null,
    backgroundId: background.id,
    level: 1,
    abilities: { ...draft.abilities },
    maxHp,
    portraitDataUrl: draft.portraitDataUrl,
  })

  return {
    ...base,
    skills,
    features,
    inventory,
    notes: {
      ...base.notes,
      appearance: draft.appearance,
    },
  }
}

export function readPortraitFile(file: File): Promise<string> {
  if (!(ALLOWED_PORTRAIT_TYPES as readonly string[]).includes(file.type)) {
    return Promise.reject(new Error('Portrait must be a JPEG, PNG, or WebP image.'))
  }
  if (file.size > MAX_PORTRAIT_BYTES) {
    return Promise.reject(new Error('Portrait file must be 2 MB or smaller.'))
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not read portrait file.'))
    }
    reader.onerror = () => reject(new Error('Could not read portrait file.'))
    reader.readAsDataURL(file)
  })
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
