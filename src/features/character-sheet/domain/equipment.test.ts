import { describe, expect, it } from 'vitest'
import { getItem } from '../compendium'
import type { CustomEquipType, InventoryItemRecord } from './character'
import { armorSpecFor, shieldBonusFor } from './equipment'

function customItem(
  customEquipType: CustomEquipType | null,
  customArmorClass: number | null = null,
): InventoryItemRecord {
  return {
    id: 'item-1',
    catalogItemId: null,
    customName: 'Homebrew',
    description: null,
    quantity: 1,
    slotIndex: 0,
    customEquipType,
    customArmorClass,
  }
}

describe('armorSpecFor', () => {
  it('limits DEX by custom armor type and falls back to default AC', () => {
    expect(armorSpecFor(customItem('light-armor', 12), undefined)).toEqual({
      base: 12,
      maxDexBonus: null,
    })
    expect(armorSpecFor(customItem('medium-armor'), undefined)).toEqual({ base: 13, maxDexBonus: 2 })
    expect(armorSpecFor(customItem('heavy-armor', 17), undefined)).toEqual({
      base: 17,
      maxDexBonus: 0,
    })
  })

  it('ignores items that are not armor and keeps catalog armor unchanged', () => {
    expect(armorSpecFor(undefined, undefined)).toBeNull()
    expect(armorSpecFor(customItem('weapon'), undefined)).toBeNull()
    expect(armorSpecFor(customItem(null), getItem('scale-mail'))).toEqual({
      base: 14,
      maxDexBonus: 2,
    })
  })
})

describe('shieldBonusFor', () => {
  it('uses the custom bonus, the standard +2, or nothing without a shield', () => {
    expect(shieldBonusFor(customItem('shield', 3))).toBe(3)
    expect(shieldBonusFor({ ...customItem(null), catalogItemId: 'shield' })).toBe(2)
    expect(shieldBonusFor(undefined)).toBe(0)
  })
})
