import type { AbilityScores } from '../../domain/character'
import type { EquipmentSlotId } from '../../domain/equipmentSlots'
import type { ItemProfile } from '../../domain/items'

export const EQUIPMENT_CHECK_IDS = [
  'weapon-proficiency',
  'armor-proficiency',
  'shield-proficiency',
  'ability-requirement',
  'class-restriction',
  'species-restriction',
  'level-requirement',
  'attunement-required',
  'attunement-limit',
  'two-handed',
  'item-conflict',
  'unusual-slot',
  'special-restriction',
] as const
export type EquipmentCheckId = (typeof EQUIPMENT_CHECK_IDS)[number]

export const EQUIPMENT_CHECK_LABELS: Record<EquipmentCheckId, string> = {
  'weapon-proficiency': 'Weapon proficiency',
  'armor-proficiency': 'Armor training',
  'shield-proficiency': 'Shield training',
  'ability-requirement': 'Ability score requirements',
  'class-restriction': 'Class restrictions',
  'species-restriction': 'Species restrictions',
  'level-requirement': 'Level requirements',
  'attunement-required': 'Missing attunement',
  'attunement-limit': 'Attunement limit',
  'two-handed': 'Two-handed weapons',
  'item-conflict': 'Conflicting items',
  'unusual-slot': 'Unusual slots',
  'special-restriction': 'Special item restrictions',
}

export type EquipmentEntry = {
  item: ItemProfile
  /** Null for an item that is attuned but not equipped. */
  slotId: EquipmentSlotId | null
  /** Zero-based order of attunement, or null when not attuned. */
  attunedIndex: number | null
}

export type EquipmentRuleContext = {
  level: number
  classId: string
  className: string
  speciesId: string
  speciesName: string
  abilities: AbilityScores
  unassignedAbilities?: readonly (keyof AbilityScores)[]
  /** Null when the class is unknown, so proficiency cannot be judged. */
  armorProficiencies: readonly string[] | null
  weaponProficiencies: readonly string[] | null
  /** Resolves ids of classes and species, including those from a campaign pack. */
  nameOf: (id: string) => string
  entries: readonly EquipmentEntry[]
}

export type RuleFinding = { reason: string; consequence: string }

export type EquipmentCheck = (
  entry: EquipmentEntry,
  context: EquipmentRuleContext,
  attunementLimit: number,
) => RuleFinding | null

/** One edition or custom rule set. Missing checks simply do not exist in that edition. */
export type EquipmentRuleset = {
  id: string
  label: string
  attunementLimit: number
  checks: Partial<Record<EquipmentCheckId, EquipmentCheck>>
}

export type RuleViolation = RuleFinding & {
  /** Stable per item and check, used to mute a single warning. */
  key: string
  checkId: EquipmentCheckId
  itemId: string
  itemName: string
}
