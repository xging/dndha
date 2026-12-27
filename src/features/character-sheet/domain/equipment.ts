import type { ItemDefinition } from '../compendium'
import type { ArmorSpec } from '../rules/engine'
import type { CustomEquipType, EquipmentRecord, InventoryItemRecord } from './character'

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

export function customEquipSlot(
  type: CustomEquipType,
  hand: 'main' | 'off' = 'main',
): keyof EquipmentRecord {
  if (type === 'weapon') return hand === 'off' ? 'offHandItemInstanceId' : 'mainHandItemInstanceId'
  if (type === 'shield') return 'shieldItemInstanceId'
  if (type === 'accessory') return 'accessoryItemInstanceIds'
  return 'armorItemInstanceId'
}

export function removeFromEquipment(equipment: EquipmentRecord, itemId: string): EquipmentRecord {
  const clear = (id: string | null) => (id === itemId ? null : id)
  return {
    mainHandItemInstanceId: clear(equipment.mainHandItemInstanceId),
    offHandItemInstanceId: clear(equipment.offHandItemInstanceId),
    armorItemInstanceId: clear(equipment.armorItemInstanceId),
    shieldItemInstanceId: clear(equipment.shieldItemInstanceId),
    accessoryItemInstanceIds: equipment.accessoryItemInstanceIds.filter((id) => id !== itemId),
  }
}

export function placeInEquipment(
  equipment: EquipmentRecord,
  itemId: string,
  slot: keyof EquipmentRecord,
): EquipmentRecord {
  const cleared = removeFromEquipment(equipment, itemId)
  return slot === 'accessoryItemInstanceIds'
    ? { ...cleared, accessoryItemInstanceIds: [...cleared.accessoryItemInstanceIds, itemId] }
    : { ...cleared, [slot]: itemId }
}

export function armorSpecFor(
  item: InventoryItemRecord | undefined,
  catalogItem: ItemDefinition | undefined,
): ArmorSpec | null {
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

export function shieldBonusFor(item: InventoryItemRecord | undefined): number {
  if (!item) return 0
  return item.customEquipType === 'shield'
    ? (item.customArmorClass ?? SHIELD_AC_BONUS)
    : SHIELD_AC_BONUS
}
