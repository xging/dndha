import { useState } from 'react'
import { getItem } from '../../compendium'
import { isAttuned } from '../../domain/attunement'
import type { CharacterRecord, InventoryItemRecord } from '../../domain/character'
import { findEquippedSlot, forgetItem } from '../../domain/equipment'
import { canStackItems, customItemRecordFields, type CustomItemInput } from './customItem'

const createInventoryId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const useCharacterInventory = (
  updateCharacter: (updater: (current: CharacterRecord) => CharacterRecord) => void,
 )=> {
  const [inventoryError, setInventoryError] = useState<string | null>(null)

  const addItem = (item: Omit<InventoryItemRecord, 'id' | 'slotIndex'>) => {
    updateCharacter((current) => {
      const occupied = new Set(
        current.inventory
          .map((inventoryItem) => inventoryItem.slotIndex)
          .filter((slotIndex): slotIndex is number => slotIndex !== null),
      )
      const slotIndex = Array.from({ length: current.inventoryCapacitySlots }, (_, index) => index).find(
        (index) => !occupied.has(index),
      )
      if (slotIndex === undefined) {
        setInventoryError('Inventory is full. Increase capacity or remove an item.')
        return current
      }
      setInventoryError(null)
      return {
        ...current,
        inventory: [...current.inventory, { ...item, id: createInventoryId(), slotIndex }],
      }
    })
  }

  const addCatalogItem = (catalogItemId: string) => {
    if (!getItem(catalogItemId)) return
    addItem({ catalogItemId, customName: null, description: null, quantity: 1 })
  }

  const addCustomItem = (input: CustomItemInput) => {
    if (!input.name.trim()) return
    addItem({ catalogItemId: null, ...customItemRecordFields(input) })
  }

  const editCustomItem = (itemId: string, updates: CustomItemInput) => {
    // The item stays where it is: a new type at most adds a warning.
    updateCharacter((current) => ({
      ...current,
      inventory: current.inventory.map((item) =>
        item.id === itemId ? { ...item, ...customItemRecordFields(updates) } : item,
      ),
    }))
  }

  const adjustInventoryQuantity = (itemId: string, delta: number) => {
    updateCharacter((current) => {
      const inventory = current.inventory
        .map((item) =>
          item.id === itemId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item,
        )
        .filter((item) => item.quantity > 0)
      return inventory.some((item) => item.id === itemId)
        ? { ...current, inventory }
        : { ...forgetItem(current, itemId), inventory }
    })
  }

  const removeInventoryItem = (itemId: string) => {
    updateCharacter((current) => ({
      ...forgetItem(current, itemId),
      inventory: current.inventory.filter((item) => item.id !== itemId),
    }))
  }

  const moveInventoryItem = (itemId: string, targetSlot: number) => {
    updateCharacter((current) => {
      if (targetSlot < 0 || targetSlot >= current.inventoryCapacitySlots) return current
      const sourceItem = current.inventory.find((item) => item.id === itemId)
      if (!sourceItem || sourceItem.slotIndex === targetSlot) return current
      const targetItem = current.inventory.find((item) => item.slotIndex === targetSlot)

      const canStack =
        targetItem !== undefined &&
        targetItem.id !== sourceItem.id &&
        // Merging would silently unequip the item or end its attunement.
        !findEquippedSlot(current.equipment, sourceItem.id) &&
        !isAttuned(current, sourceItem.id) &&
        canStackItems(sourceItem, targetItem)

      if (canStack && targetItem) {
        return {
          ...current,
          inventory: current.inventory
            .filter((item) => item.id !== sourceItem.id)
            .map((item) =>
              item.id === targetItem.id
                ? { ...item, quantity: item.quantity + sourceItem.quantity }
                : item,
            ),
        }
      }

      return {
        ...current,
        inventory: current.inventory.map((item) => {
          if (item.id === itemId) return { ...item, slotIndex: targetSlot }
          if (targetItem && item.id === targetItem.id) return { ...item, slotIndex: sourceItem.slotIndex }
          return item
        }),
      }
    })
  }

  const adjustCapacity = (delta: number) => {
    updateCharacter((current) => {
      const occupiedCapacity = Math.max(1, ...current.inventory.map((item) => (item.slotIndex ?? -1) + 1))
      const nextCapacity = Math.max(occupiedCapacity, Math.min(100, current.inventoryCapacitySlots + delta))
      if (nextCapacity === current.inventoryCapacitySlots) return current
      return { ...current, inventoryCapacitySlots: nextCapacity }
    })
  }

  const setCurrency = (coin: keyof CharacterRecord['currency'], raw: string) => {
    const value = raw === '' ? 0 : Number.parseInt(raw, 10)
    if (Number.isNaN(value) || value < 0) return
    updateCharacter((current) => ({
      ...current,
      currency: { ...current.currency, [coin]: value },
    }))
  }

  const consumeInventoryItem = (itemId: string) => {
    updateCharacter((current) => {
      const inventoryItem = current.inventory.find((item) => item.id === itemId)
      if (!inventoryItem) return current
      let next = current
      if (current.ruleset !== 'free' && inventoryItem.catalogItemId === 'potion-of-healing') {
        next = { ...current, currentHp: Math.min(current.maxHp, current.currentHp + 7) }
      } else if (current.ruleset !== 'free' && inventoryItem.catalogItemId === 'potion-of-greater-healing') {
        next = { ...current, currentHp: Math.min(current.maxHp, current.currentHp + 14) }
      }
      const nextQuantity = inventoryItem.quantity - 1
      return {
        ...(nextQuantity > 0 ? next : forgetItem(next, itemId)),
        inventory:
          nextQuantity > 0
            ? next.inventory.map((item) =>
                item.id === itemId ? { ...item, quantity: nextQuantity } : item,
              )
            : next.inventory.filter((item) => item.id !== itemId),
      }
    })
  }

  return {
    inventoryError,
    addCatalogItem,
    addCustomItem,
    editCustomItem,
    adjustInventoryQuantity,
    moveInventoryItem,
    adjustCapacity,
    setCurrency,
    consumeInventoryItem,
    removeInventoryItem,
  }
}
