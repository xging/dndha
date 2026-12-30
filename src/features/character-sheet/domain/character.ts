import type { EquipmentRulesConfig } from '../rules/equipment/config'
import type { EquipmentSlotId, WearSlotId } from './equipmentSlots'
import type { CharacterElement, GameItemDefinition } from './gameContent'

export const ABILITY_IDS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
export type AbilityId = (typeof ABILITY_IDS)[number]
export type AbilityScores = Record<AbilityId, number>

export type RulesetId = 'dnd-5e-2024' | 'free'

export type Currency = {
  cp: number
  sp: number
  ep: number
  gp: number
  pp: number
}

export type SkillProficiencyLevel = 'none' | 'proficient' | 'expertise'

export type CharacterSkillRecord = {
  skillId: string
  proficiency: SkillProficiencyLevel
  customBonus: number
}

export type CharacterFeatureSource = 'species' | 'class' | 'subclass' | 'feat' | 'background' | 'custom'

export type CharacterFeatureRecord = {
  id: string
  source: CharacterFeatureSource
  name: string
  description: string
  usesRemaining: number | null
  maxUses: number | null
  recharge: 'short' | 'long' | null
}

export type CharacterSpellRecord = {
  spellId: string
  prepared: boolean
  alwaysPrepared?: boolean
  custom?: { name: string; description: string; level: number | null }
  /** Character-local copy; the original catalog definition is unchanged. */
  definition?: GameItemDefinition
  upgradeLevel?: number
}

export type FreeResource = {
  id: string
  name: string
  current: number
  max: number
}

export type FreeCharacterData = {
  customProfile: Partial<Record<'speciesId' | 'classId' | 'backgroundId' | 'subclassId', string>>
  profileLabels?: Partial<Record<'speciesId' | 'classId' | 'backgroundId' | 'subclassId', string>>
  abilityModifiers: Partial<AbilityScores>
  savingThrows: Partial<AbilityScores>
  skillBonuses: Partial<Record<string, number>>
  spellAttack: number | null
  spellSaveDc: number | null
  resources: FreeResource[]
}

export const createFreeCharacterData = (): FreeCharacterData => {
  return {
    customProfile: {},
    abilityModifiers: {},
    savingThrows: {},
    skillBonuses: {},
    spellAttack: null,
    spellSaveDc: null,
    resources: [],
  }
}

export type CustomEquipType =
  | 'weapon'
  | 'light-armor'
  | 'medium-armor'
  | 'heavy-armor'
  | 'shield'
  | 'accessory'

export const ITEM_BONUS_KEYS = [
  'ac',
  'initiative',
  'speed',
  'savingThrows',
  'spellAttack',
  'spellSaveDc',
  ...ABILITY_IDS,
] as const
export type ItemBonuses = Partial<Record<(typeof ITEM_BONUS_KEYS)[number], number>>

/** Optional rules of a custom item; every field may be left out. */
export type CustomItemTraits = {
  wearSlot?: WearSlotId
  weaponTraining?: 'simple' | 'martial'
  twoHanded?: boolean
  requiresAttunement?: boolean
  abilityRequirements?: Partial<AbilityScores>
  minLevel?: number
  classIds?: string[]
  speciesIds?: string[]
  /** Equipped items with the same tag conflict with each other. */
  conflictTag?: string
  /** Free-text condition the app can only remind about. */
  restriction?: string
  effects?: string
  bonuses?: ItemBonuses
}

export type InventoryItemRecord = {
  id: string
  catalogItemId: string | null
  customName: string | null
  customIconId?: string | null
  /** Free text like the catalog, e.g. "1d8 slashing". */
  customDamage?: string | null
  /** Free text like the catalog, e.g. "15 gp". */
  customCost?: string | null
  /** Pounds per single item. */
  customWeight?: number | null
  /** Decides the fitting slots; missing means the item goes to an extra slot. */
  customEquipType?: CustomEquipType | null
  /** Base AC for armor types, AC bonus for shields. */
  customArmorClass?: number | null
  customImageDataUrl?: string | null
  customTraits?: CustomItemTraits | null
  /** The player switched off this item's bonuses, armor and shield AC included. */
  bonusesDisabled?: boolean
  description: string | null
  quantity: number
  slotIndex: number | null
}

/** Inventory item ids by slot; an empty slot has no key. */
export type EquipmentRecord = {
  slots: Partial<Record<EquipmentSlotId, string>>
}

export type CharacterNotes = {
  backstory: string
  personalityTraits: string
  ideals: string
  bonds: string
  flaws: string
  appearance: string
  additionalNotes: string
}

export type CharacterProfile = {
  alignment: string
  age: string
  gender: string
  height: string
  weight: string
  languages: string[]
}

export type CharacterSetup = {
  unassignedAbilities: AbilityId[]
  hpUnset: boolean
}

export type CharacterRecord = {
  id: string
  schemaVersion: 1
  ruleset: RulesetId
  automationMode?: 'automatic' | 'manual'
  free?: FreeCharacterData
  profile?: CharacterProfile
  setup?: CharacterSetup
  resources?: FreeResource[]
  savingThrowProficiencies?: AbilityId[]
  spellAttackOverride?: number | null
  spellSaveDcOverride?: number | null
  spellSlotCapacity?: number[]
  pactMagic?: { spent: number; capacityOverride?: number; slotLevelOverride?: number }
  createdAt: number
  updatedAt: number
  name: string
  portraitDataUrl: string | null
  /** Legacy artwork used until the player replaces or removes their photo. */
  fullBodyImageDataUrl?: string | null
  speciesId: string
  classId: string
  subclassId: string | null
  backgroundId: string
  level: number
  experience: number
  abilities: AbilityScores
  abilityOverrides: Partial<AbilityScores>
  currentHp: number
  maxHp: number
  maxHpOverride?: number
  calculatedMaxHp?: number
  tempHp: number
  activeEffects?: string[]
  concentrationSpellId?: string | null
  autoLevelHp?: boolean
  autoLevelAbilities?: boolean
  hitDiceUsed: number
  deathSavesSuccesses: number
  deathSavesFailures: number
  speedOverride: number | null
  armorClassOverride: number | null
  initiativeBonusOverride: number | null
  skills: CharacterSkillRecord[]
  features: CharacterFeatureRecord[]
  spells: CharacterSpellRecord[]
  /** User-authored catalog items; absent on records saved before the universal catalog. */
  elements?: CharacterElement[]
  /** 'none' stops the catalog offering ready-made content; absent means D&D 2024. */
  contentPreset?: 'none'
  spellSlotOverrides: Record<string, number> | null
  inventory: InventoryItemRecord[]
  inventoryCapacitySlots: number
  equipment: EquipmentRecord
  /** In order of attunement; independent of what is equipped. */
  attunedItemInstanceIds?: string[]
  equipmentRules?: EquipmentRulesConfig
  currency: Currency
  notes: CharacterNotes
  worldId?: string
  campaignId?: string
  campaignName?: string
  campaignVersion?: number
}

export type CreateCharacterInput = {
  id?: string
  ruleset?: RulesetId
  name: string
  speciesId: string
  classId: string
  subclassId?: string | null
  backgroundId: string
  level?: number
  abilities: AbilityScores
  maxHp: number
  portraitDataUrl?: string | null
  campaignId?: string
  campaignName?: string
  campaignVersion?: number
}

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `character-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export const createEmptyEquipment = (): EquipmentRecord => {
  return { slots: {} }
}

export const createEmptyNotes = (): CharacterNotes => {
  return {
    backstory: '',
    personalityTraits: '',
    ideals: '',
    bonds: '',
    flaws: '',
    appearance: '',
    additionalNotes: '',
  }
}

export const createCharacterRecord = (input: CreateCharacterInput): CharacterRecord => {
  const now = Date.now()
  const level = input.level ?? 1
  return {
    id: input.id ?? createId(),
    schemaVersion: 1,
    ruleset: input.ruleset ?? 'dnd-5e-2024',
    automationMode: 'manual',
    ...(input.ruleset === 'free' ? { free: createFreeCharacterData() } : {}),
    createdAt: now,
    updatedAt: now,
    name: input.name,
    portraitDataUrl: input.portraitDataUrl ?? null,
    speciesId: input.speciesId,
    classId: input.classId,
    subclassId: input.subclassId ?? null,
    backgroundId: input.backgroundId,
    level,
    experience: 0,
    abilities: { ...input.abilities },
    abilityOverrides: {},
    currentHp: input.maxHp,
    maxHp: input.maxHp,
    tempHp: 0,
    hitDiceUsed: 0,
    deathSavesSuccesses: 0,
    deathSavesFailures: 0,
    speedOverride: null,
    armorClassOverride: null,
    initiativeBonusOverride: null,
    skills: [],
    features: [],
    spells: [],
    spellSlotOverrides: null,
    inventory: [],
    inventoryCapacitySlots: 20,
    equipment: createEmptyEquipment(),
    currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    notes: createEmptyNotes(),
    ...(input.campaignId ? { campaignId: input.campaignId } : {}),
    ...(input.campaignName ? { campaignName: input.campaignName } : {}),
    ...(input.campaignVersion ? { campaignVersion: input.campaignVersion } : {}),
  }
}

export const characterPhoto = (record: CharacterRecord): string | null => {
  return record.fullBodyImageDataUrl || record.portraitDataUrl
}

export const cloneCharacterRecord = (record: CharacterRecord): CharacterRecord => {
  return JSON.parse(JSON.stringify(record)) as CharacterRecord
};
