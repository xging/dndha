import { getItem } from '../compendium'
import { isAbilityAssigned } from './characterProfile'
import { initiativeBonus, effectiveAbilities, type ArmorSpec } from '../rules/engine'
import {
  ABILITY_IDS,
  type AbilityScores,
  type CharacterRecord,
  type InventoryItemRecord,
  type ItemBonuses,
} from './character'
import { EXTRA_SLOT_IDS, PRIMARY_SLOT_IDS, type EquipmentSlotId } from './equipmentSlots'
import { armorSpecFor, itemName, resolveItemProfile, shieldBonusFor } from './items'

export type EquipmentStats = {
  armor: ArmorSpec | null
  shieldBonus: number
  bonuses: ItemBonuses
  /** Ability scores with item bonuses. A manual override always wins over an item. */
  abilities: AbilityScores
}

const ARMOR_SLOT_ORDER: readonly EquipmentSlotId[] = ['chest', ...PRIMARY_SLOT_IDS, ...EXTRA_SLOT_IDS]
const SHIELD_SLOT_ORDER: readonly EquipmentSlotId[] = ['off-hand', ...PRIMARY_SLOT_IDS, ...EXTRA_SLOT_IDS]

export const equipmentBonusSources = (record: CharacterRecord) => {
  const equippedIds = new Set(Object.values(record.equipment.slots))
  return record.inventory
    .filter((item) => equippedIds.has(item.id) && !item.bonusesDisabled)
    .map((item) => ({ id: item.id, name: itemName(item), bonuses: resolveItemProfile(item).bonuses }))
}

export const freeStatBreakdown = (base: number | null, sources: ReturnType<typeof equipmentBonusSources>, key: keyof ItemBonuses) => {
  const items = sources.flatMap(({ id, name, bonuses }) => {
    const value = bonuses[key]
    return value ? [{ id, name, value }] : []
  })
  const total = (base ?? 0) + items.reduce((sum, item) => sum + item.value, 0)
  return { items, total, assigned: base !== null || items.length > 0 }
}

/**
 * Numbers granted by equipped items. Rule warnings never change them: the player decides
 * per item whether its bonuses apply.
 */
export const equipmentStats = (record: CharacterRecord): EquipmentStats => {
  const active = (slotId: EquipmentSlotId): InventoryItemRecord | undefined => {
    const item = record.inventory.find((entry) => entry.id === record.equipment.slots[slotId])
    return item && !item.bonusesDisabled ? item : undefined
  }

  // Only one suit of armor and one shield count, even when several are equipped.
  let armor: ArmorSpec | null = null
  for (const slotId of ARMOR_SLOT_ORDER) {
    const item = active(slotId)
    armor = armorSpecFor(item, item?.catalogItemId ? getItem(item.catalogItemId) : undefined)
    if (armor) break
  }
  let shieldBonus = 0
  for (const slotId of SHIELD_SLOT_ORDER) {
    const item = active(slotId)
    if (item && resolveItemProfile(item).kind === 'shield') {
      shieldBonus = shieldBonusFor(item)
      break
    }
  }

  const bonuses: ItemBonuses = {}
  for (const source of equipmentBonusSources(record)) {
    for (const [key, value] of Object.entries(source.bonuses)) {
      const bonusKey = key as keyof ItemBonuses
      bonuses[bonusKey] = (bonuses[bonusKey] ?? 0) + value
    }
  }

  const abilities = effectiveAbilities(record)
  for (const ability of ABILITY_IDS) {
    if (record.abilityOverrides[ability] !== undefined) continue
    const bonus = bonuses[ability]
    if (bonus) abilities[ability] = Math.min(30, Math.max(1, abilities[ability] + bonus))
  }
  return { armor, shieldBonus, bonuses, abilities }
}

/** Retained for consumers of the character model outside the sheet. */
export const characterInitiative = (record: CharacterRecord): number | null => {
  const stats = equipmentStats(record)
  if (record.ruleset === 'free') {
    const bonus = stats.bonuses.initiative
    return record.initiativeBonusOverride === null && bonus === undefined
      ? null : (record.initiativeBonusOverride ?? 0) + (bonus ?? 0)
  }
  return record.initiativeBonusOverride ?? (isAbilityAssigned(record, 'dex')
    ? initiativeBonus({ dexScore: stats.abilities.dex, miscBonus: stats.bonuses.initiative }) : null)
};
