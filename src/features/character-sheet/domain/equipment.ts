import type { CharacterRecord, EquipmentRecord } from './character'
import {
  EQUIPMENT_SLOT_IDS,
  EXTRA_SLOT_IDS,
  type EquipmentSlotId,
  type PrimarySlotId,
} from './equipmentSlots'

/** Equipment only knows slots and item ids. Whether an item is allowed is not its concern. */
export const findEquippedSlot = (
  equipment: EquipmentRecord,
  itemId: string,
): EquipmentSlotId | null => {
  return EQUIPMENT_SLOT_IDS.find((slotId) => equipment.slots[slotId] === itemId) ?? null
}

export const unequipItem = (equipment: EquipmentRecord, itemId: string): EquipmentRecord => {
  const slotId = findEquippedSlot(equipment, itemId)
  if (!slotId) return equipment
  const slots = { ...equipment.slots }
  delete slots[slotId]
  return { slots }
}

/**
 * Puts an item into a slot. A new item replaces the occupant, which stays in the inventory;
 * an item that was already equipped swaps places with the occupant.
 */
export const equipInSlot = (
  equipment: EquipmentRecord,
  itemId: string,
  slotId: EquipmentSlotId,
): EquipmentRecord => {
  const from = findEquippedSlot(equipment, itemId)
  if (from === slotId) return equipment
  const occupant = equipment.slots[slotId]
  const slots = { ...unequipItem(equipment, itemId).slots, [slotId]: itemId }
  if (from && occupant) slots[from] = occupant
  return { slots }
}

/** First free fitting slot, then a free extra slot for items without one; null means "ask". */
export const suggestSlot = (
  equipment: EquipmentRecord,
  fittingSlots: readonly PrimarySlotId[],
): EquipmentSlotId | null => {
  const candidates: readonly EquipmentSlotId[] =
    fittingSlots.length > 0 ? fittingSlots : EXTRA_SLOT_IDS
  return candidates.find((slotId) => !equipment.slots[slotId]) ?? null
}

/** Clears every reference to an item that is leaving the inventory. */
export const forgetItem = (record: CharacterRecord, itemId: string): CharacterRecord => {
  const rules = record.equipmentRules
  return {
    ...record,
    equipment: unequipItem(record.equipment, itemId),
    ...(record.attunedItemInstanceIds
      ? { attunedItemInstanceIds: record.attunedItemInstanceIds.filter((id) => id !== itemId) }
      : {}),
    ...(rules
      ? {
          equipmentRules: {
            ...rules,
            homebrew: {
              ...rules.homebrew,
              mutedWarnings: rules.homebrew.mutedWarnings.filter(
                (key) => !key.startsWith(`${itemId}:`),
              ),
            },
          },
        }
      : {}),
  }
}

/** Shape stored before the 14 + 10 slot model. */
type LegacyEquipment = {
  mainHandItemInstanceId?: string | null
  offHandItemInstanceId?: string | null
  armorItemInstanceId?: string | null
  shieldItemInstanceId?: string | null
  accessoryItemInstanceIds?: string[]
}

/**
 * Upgrades stored equipment and drops references to missing items. Legacy items always
 * stay in the inventory, so the worst case is an item that has to be equipped again.
 */
export const normalizeEquipment = (record: CharacterRecord): CharacterRecord => {
  const stored = record.equipment as Partial<EquipmentRecord> & LegacyEquipment
  const known = new Set(record.inventory.map((item) => item.id))
  const slots: EquipmentRecord['slots'] = {}
  const used = new Set<string>()
  const place = (itemId: string | null | undefined, preferred: readonly EquipmentSlotId[]) => {
    if (!itemId || !known.has(itemId) || used.has(itemId)) return
    const slotId = preferred.find((candidate) => !slots[candidate])
    if (!slotId) return
    slots[slotId] = itemId
    used.add(itemId)
  }

  if (stored.slots) {
    for (const slotId of EQUIPMENT_SLOT_IDS) place(stored.slots[slotId], [slotId])
  } else {
    place(stored.mainHandItemInstanceId, ['main-hand'])
    place(stored.offHandItemInstanceId, ['off-hand'])
    place(stored.armorItemInstanceId, ['chest'])
    // The old model allowed an off-hand weapon and a shield together.
    place(stored.shieldItemInstanceId, ['off-hand', ...EXTRA_SLOT_IDS])
    for (const itemId of stored.accessoryItemInstanceIds ?? []) place(itemId, EXTRA_SLOT_IDS)
  }
  return { ...record, equipment: { slots } }
};
