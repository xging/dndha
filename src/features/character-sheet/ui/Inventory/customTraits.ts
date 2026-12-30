import {
  ABILITY_IDS,
  ITEM_BONUS_KEYS,
  type AbilityId,
  type CustomEquipType,
  type CustomItemTraits,
  type ItemBonuses,
} from '../../domain/character'
import type { WearSlotId } from '../../domain/equipmentSlots'

/** Raw form values; numbers stay strings until the form is submitted. */
export type TraitsDraft = {
  wearSlot: WearSlotId | ''
  weaponTraining: 'simple' | 'martial' | ''
  twoHanded: boolean
  requiresAttunement: boolean
  abilityRequirements: Partial<Record<AbilityId, string>>
  minLevel: string
  classIds: string[]
  speciesIds: string[]
  conflictTag: string
  restriction: string
  effects: string
  bonuses: Partial<Record<keyof ItemBonuses, string>>
}

export const EMPTY_TRAITS_DRAFT: TraitsDraft = {
  wearSlot: '',
  weaponTraining: '',
  twoHanded: false,
  requiresAttunement: false,
  abilityRequirements: {},
  minLevel: '',
  classIds: [],
  speciesIds: [],
  conflictTag: '',
  restriction: '',
  effects: '',
  bonuses: {},
}

const toText = <K extends string>(values: Partial<Record<K, number>> = {}) => {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, String(value)]),
  ) as Partial<Record<K, string>>
}

export const traitsDraft = (traits: CustomItemTraits | null | undefined): TraitsDraft => {
  if (!traits) return EMPTY_TRAITS_DRAFT
  return {
    wearSlot: traits.wearSlot ?? '',
    weaponTraining: traits.weaponTraining ?? '',
    twoHanded: traits.twoHanded ?? false,
    requiresAttunement: traits.requiresAttunement ?? false,
    abilityRequirements: toText<AbilityId>(traits.abilityRequirements),
    minLevel: traits.minLevel ? String(traits.minLevel) : '',
    classIds: traits.classIds ?? [],
    speciesIds: traits.speciesIds ?? [],
    conflictTag: traits.conflictTag ?? '',
    restriction: traits.restriction ?? '',
    effects: traits.effects ?? '',
    bonuses: toText<keyof ItemBonuses>(traits.bonuses),
  }
}

/** Keeps whole numbers other than zero, in a fixed key order. */
const parseNumbers = <K extends string>(
  keys: readonly K[],
  raw: Partial<Record<K, string>>,
  min: number,
): Partial<Record<K, number>> | null => {
  const result: Partial<Record<K, number>> = {}
  for (const key of keys) {
    const value = Number.parseInt(raw[key] ?? '', 10)
    if (Number.isFinite(value) && value !== 0 && value >= min) result[key] = value
  }
  return Object.keys(result).length > 0 ? result : null
}

/** Drops empty fields; null means the item has no special rules at all. */
export const parseTraits = (
  draft: TraitsDraft,
  equipType: CustomEquipType | null,
): CustomItemTraits | null => {
  const isWeapon = equipType === 'weapon'
  const abilityRequirements = parseNumbers(ABILITY_IDS, draft.abilityRequirements, 1)
  const minLevel = parseNumbers(['level'], { level: draft.minLevel }, 1)?.level
  const bonuses = parseNumbers(ITEM_BONUS_KEYS, draft.bonuses, Number.NEGATIVE_INFINITY)
  const conflictTag = draft.conflictTag.trim()
  const restriction = draft.restriction.trim()
  const effects = draft.effects.trim()
  const traits: CustomItemTraits = {
    // Type-specific fields must not survive a change of type.
    ...(equipType === 'accessory' && draft.wearSlot ? { wearSlot: draft.wearSlot } : {}),
    ...(isWeapon && draft.weaponTraining ? { weaponTraining: draft.weaponTraining } : {}),
    ...(isWeapon && draft.twoHanded ? { twoHanded: true } : {}),
    ...(draft.requiresAttunement ? { requiresAttunement: true } : {}),
    ...(abilityRequirements ? { abilityRequirements } : {}),
    ...(minLevel ? { minLevel } : {}),
    ...(draft.classIds.length > 0 ? { classIds: [...draft.classIds].sort() } : {}),
    ...(draft.speciesIds.length > 0 ? { speciesIds: [...draft.speciesIds].sort() } : {}),
    ...(conflictTag ? { conflictTag } : {}),
    ...(restriction ? { restriction } : {}),
    ...(effects ? { effects } : {}),
    ...(bonuses ? { bonuses } : {}),
  }
  return Object.keys(traits).length > 0 ? traits : null
}
