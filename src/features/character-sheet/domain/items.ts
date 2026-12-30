import { getItem, type ItemDefinition } from '../compendium'
import type { ArmorSpec } from '../rules/engine'
import type { AbilityScores, CustomEquipType, InventoryItemRecord, ItemBonuses } from './character'
import { slotsForWear, type PrimarySlotId } from './equipmentSlots'

export type ItemKind = CustomEquipType | 'gear'

/** One shape for catalog and custom items, so nothing downstream cares where an item came from. */
export type ItemProfile = {
  /** Inventory instance id. */
  id: string
  name: string
  kind: ItemKind
  /** Body slots the item is made for. Extra slots accept everything. */
  slots: PrimarySlotId[]
  /** Null when unknown, e.g. a homebrew weapon the player did not classify. */
  weaponTraining: 'simple' | 'martial' | null
  twoHanded: boolean
  metal: boolean
  requiresAttunement: boolean
  abilityRequirements: Partial<AbilityScores>
  minLevel: number | null
  classIds: string[]
  speciesIds: string[]
  conflictTag: string | null
  restriction: string | null
  effects: string | null
  bonuses: ItemBonuses
}

export const SHIELD_AC_BONUS = 2

/** AC used when the player leaves the field blank: base AC for armor, a bonus for shields. */
export const DEFAULT_CUSTOM_ARMOR_CLASS: Partial<Record<CustomEquipType, number>> = {
  'light-armor': 11,
  'medium-armor': 13,
  'heavy-armor': 16,
  shield: SHIELD_AC_BONUS,
}

const MAX_DEX_BONUS: Partial<Record<CustomEquipType, number | null>> = {
  'light-armor': null,
  'medium-armor': 2,
  'heavy-armor': 0,
}

export const isArmorKind = (kind: ItemKind): boolean => {
  return kind === 'light-armor' || kind === 'medium-armor' || kind === 'heavy-armor'
}

export const armorSpecFor = (
  item: InventoryItemRecord | undefined,
  catalogItem: ItemDefinition | undefined,
): ArmorSpec | null => {
  if (catalogItem) {
    return catalogItem.armorBase
      ? { base: catalogItem.armorBase, maxDexBonus: catalogItem.maxDexBonus ?? null }
      : null
  }
  const type = item?.customEquipType
  const maxDexBonus = type ? MAX_DEX_BONUS[type] : undefined
  if (!type || maxDexBonus === undefined) return null
  return { base: item.customArmorClass ?? DEFAULT_CUSTOM_ARMOR_CLASS[type] ?? 10, maxDexBonus }
}

export const shieldBonusFor = (item: InventoryItemRecord | undefined): number => {
  if (!item) return 0
  return item.customEquipType === 'shield'
    ? (item.customArmorClass ?? SHIELD_AC_BONUS)
    : SHIELD_AC_BONUS
}

const catalogKind = (item: ItemDefinition): ItemKind => {
  if (item.category === 'Weapons') return 'weapon'
  if (item.category !== 'Armor') return 'gear'
  if (item.type === 'Shield') return 'shield'
  const type = item.type.toLowerCase()
  if (type.includes('heavy')) return 'heavy-armor'
  if (type.includes('medium')) return 'medium-armor'
  return 'light-armor'
}

const slotsForKind = (kind: ItemKind): PrimarySlotId[] => {
  if (kind === 'weapon') return ['main-hand', 'off-hand']
  if (kind === 'shield') return ['off-hand', 'main-hand']
  return isArmorKind(kind) ? ['chest'] : []
}

export const itemName = (item: InventoryItemRecord): string => {
  return (
    item.customName ?? (item.catalogItemId ? getItem(item.catalogItemId)?.name : null) ?? 'Unknown Item'
  )
}

export const resolveItemProfile = (item: InventoryItemRecord): ItemProfile => {
  const catalogItem = item.catalogItemId ? getItem(item.catalogItemId) : undefined
  if (catalogItem) {
    const kind = catalogKind(catalogItem)
    return {
      id: item.id,
      name: itemName(item),
      kind,
      slots: slotsForKind(kind),
      weaponTraining:
        kind !== 'weapon' ? null : catalogItem.type.startsWith('Martial') ? 'martial' : 'simple',
      twoHanded: catalogItem.twoHanded ?? false,
      metal: catalogItem.metal ?? false,
      requiresAttunement: catalogItem.requiresAttunement ?? false,
      abilityRequirements: catalogItem.abilityRequirements ?? {},
      minLevel: null,
      classIds: [],
      speciesIds: [],
      conflictTag: null,
      restriction: null,
      effects: null,
      bonuses: {},
    }
  }

  const kind = item.customEquipType ?? 'gear'
  const traits = item.customTraits ?? {}
  return {
    id: item.id,
    name: itemName(item),
    kind,
    slots:
      kind === 'accessory' && traits.wearSlot ? slotsForWear(traits.wearSlot) : slotsForKind(kind),
    weaponTraining: kind === 'weapon' ? (traits.weaponTraining ?? null) : null,
    twoHanded: kind === 'weapon' && (traits.twoHanded ?? false),
    metal: false,
    requiresAttunement: traits.requiresAttunement ?? false,
    abilityRequirements: traits.abilityRequirements ?? {},
    minLevel: traits.minLevel ?? null,
    classIds: traits.classIds ?? [],
    speciesIds: traits.speciesIds ?? [],
    conflictTag: traits.conflictTag ?? null,
    restriction: traits.restriction ?? null,
    effects: traits.effects ?? null,
    bonuses: traits.bonuses ?? {},
  }
};
