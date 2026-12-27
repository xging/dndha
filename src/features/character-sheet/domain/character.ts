export const ABILITY_IDS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
export type AbilityId = (typeof ABILITY_IDS)[number]
export type AbilityScores = Record<AbilityId, number>

export type RulesetId = 'dnd-5e-2024'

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
}

export type CustomEquipType =
  | 'weapon'
  | 'light-armor'
  | 'medium-armor'
  | 'heavy-armor'
  | 'shield'
  | 'accessory'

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
  /** Decides the equipment slot; missing means the item cannot be equipped. */
  customEquipType?: CustomEquipType | null
  /** Base AC for armor types, AC bonus for shields. */
  customArmorClass?: number | null
  description: string | null
  quantity: number
  slotIndex: number | null
}

export type EquipmentRecord = {
  mainHandItemInstanceId: string | null
  offHandItemInstanceId: string | null
  armorItemInstanceId: string | null
  shieldItemInstanceId: string | null
  accessoryItemInstanceIds: string[]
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

export type CharacterRecord = {
  id: string
  schemaVersion: 1
  ruleset: RulesetId
  createdAt: number
  updatedAt: number
  name: string
  portraitDataUrl: string | null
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
  tempHp: number
  hitDiceUsed: number
  deathSavesSuccesses: number
  deathSavesFailures: number
  speedOverride: number | null
  armorClassOverride: number | null
  initiativeBonusOverride: number | null
  skills: CharacterSkillRecord[]
  features: CharacterFeatureRecord[]
  spells: CharacterSpellRecord[]
  spellSlotOverrides: Record<string, number> | null
  inventory: InventoryItemRecord[]
  inventoryCapacitySlots: number
  equipment: EquipmentRecord
  currency: Currency
  notes: CharacterNotes
  worldId?: string
  campaignId?: string
  campaignName?: string
  campaignVersion?: number
}

export type CreateCharacterInput = {
  id?: string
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

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `character-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function createEmptyEquipment(): EquipmentRecord {
  return {
    mainHandItemInstanceId: null,
    offHandItemInstanceId: null,
    armorItemInstanceId: null,
    shieldItemInstanceId: null,
    accessoryItemInstanceIds: [],
  }
}

export function createEmptyNotes(): CharacterNotes {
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

export function createCharacterRecord(input: CreateCharacterInput): CharacterRecord {
  const now = Date.now()
  const level = input.level ?? 1
  return {
    id: input.id ?? createId(),
    schemaVersion: 1,
    ruleset: 'dnd-5e-2024',
    createdAt: now,
    updatedAt: now,
    name: input.name,
    portraitDataUrl: input.portraitDataUrl ?? null,
    fullBodyImageDataUrl: null,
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

export function cloneCharacterRecord(record: CharacterRecord): CharacterRecord {
  return JSON.parse(JSON.stringify(record)) as CharacterRecord
}
