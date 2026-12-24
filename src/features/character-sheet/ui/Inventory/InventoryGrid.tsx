import { useState } from 'react'
import { getItem } from '../../compendium'
import type { CharacterRecord, EquipmentRecord, InventoryItemRecord } from '../../domain/character'
import { AddItemModal } from './AddItemModal'
import { ItemDetailsPanel } from './ItemDetailsPanel'
import { RpgItemIcon, resolveItemIconId, type RpgIconId } from './RpgIcons'
import './InventoryGrid.css'

export type InventoryGridProps = {
  character: CharacterRecord
  inventoryError: string | null
  equipmentError: string | null
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: {
    name: string
    iconId: RpgIconId
    description: string
    quantity: number
  }) => void
  onEditCustomItem: (
    itemId: string,
    updates: { name: string; iconId: RpgIconId; description: string; quantity: number },
  ) => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onMoveOrStackItem: (itemId: string, targetSlot: number) => void
  onAdjustCapacity: (delta: number) => void
  onSetCurrency: (coin: keyof CharacterRecord['currency'], raw: string) => void
  onConsumeItem: (itemId: string) => void
  onEquipItem: (itemId: string, slot?: 'main' | 'off' | 'accessory') => void
  onUnequipItem: (slot: keyof EquipmentRecord | 'accessory', itemId?: string) => void
  onRemoveItem: (itemId: string) => void
}

function isItemEquipped(itemId: string, equipment: EquipmentRecord): boolean {
  return (
    equipment.mainHandItemInstanceId === itemId ||
    equipment.offHandItemInstanceId === itemId ||
    equipment.armorItemInstanceId === itemId ||
    equipment.shieldItemInstanceId === itemId ||
    equipment.accessoryItemInstanceIds.includes(itemId)
  )
}

export function InventoryGrid({
  character,
  inventoryError,
  equipmentError,
  onAddCatalogItem,
  onAddCustomItem,
  onEditCustomItem,
  onAdjustQuantity,
  onMoveOrStackItem,
  onAdjustCapacity,
  onSetCurrency,
  onConsumeItem,
  onEquipItem,
  onUnequipItem,
  onRemoveItem,
}: InventoryGridProps) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [movingItemId, setMovingItemId] = useState<string | null>(null)
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)

  const selectedItem: InventoryItemRecord | null = selectedItemId
    ? character.inventory.find((i) => i.id === selectedItemId) ?? null
    : null

  const movingItem = movingItemId
    ? character.inventory.find((i) => i.id === movingItemId) ?? null
    : null

  const handleSlotClick = (slotIndex: number, item: InventoryItemRecord | undefined) => {
    if (movingItemId) {
      onMoveOrStackItem(movingItemId, slotIndex)
      setMovingItemId(null)
      return
    }
    if (item) {
      setSelectedItemId(item.id)
    }
  }

  return (
    <div className="rpg-inv">
      <div className="sheet-currency-grid" aria-label="Currency">
        {(['cp', 'sp', 'ep', 'gp', 'pp'] as const).map((coin) => (
          <label className="sheet-currency-field" key={coin}>
            <span>{coin.toUpperCase()}</span>
            <input
              type="number"
              min={0}
              aria-label={`${coin.toUpperCase()} currency`}
              value={character.currency[coin]}
              onChange={(event) => onSetCurrency(coin, event.target.value)}
            />
          </label>
        ))}
      </div>

      {inventoryError && (
        <p className="sheet-inline-error" role="alert">
          {inventoryError}
        </p>
      )}
      {equipmentError && (
        <p className="sheet-inline-error" role="alert">
          {equipmentError}
        </p>
      )}

      <div className="rpg-inv-toolbar">
        <span className="rpg-inv-count">
          {character.inventory.length}/{character.inventoryCapacitySlots} slots
        </span>
        <div className="rpg-inv-toolbar-actions">
          <div className="sheet-feature-uses">
            <button
              type="button"
              className="sheet-chip-btn"
              aria-label="Decrease inventory capacity"
              disabled={character.inventoryCapacitySlots <= 1}
              onClick={() => onAdjustCapacity(-1)}
            >
              −
            </button>
            <button
              type="button"
              className="sheet-chip-btn"
              aria-label="Increase inventory capacity"
              disabled={character.inventoryCapacitySlots >= 100}
              onClick={() => onAdjustCapacity(1)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="sheet-btn rpg-inv-add-btn"
            onClick={() => setShowAddModal(true)}
          >
            + Add Item
          </button>
        </div>
      </div>

      {movingItem && (
        <div className="rpg-inv-move-banner" role="status">
          <span>
            Tap any slot to move{' '}
            <strong>
              {movingItem.customName ??
                (movingItem.catalogItemId ? getItem(movingItem.catalogItemId)?.name : null) ??
                'item'}
            </strong>
          </span>
          <button
            type="button"
            className="sheet-chip-btn"
            onClick={() => setMovingItemId(null)}
          >
            Cancel
          </button>
        </div>
      )}

      <div className="rpg-bag-grid" role="grid" aria-label="Inventory grid">
        {Array.from({ length: character.inventoryCapacitySlots }, (_, slotIndex) => {
          const item = character.inventory.find((inv) => inv.slotIndex === slotIndex)
          const catalogItem = item?.catalogItemId ? getItem(item.catalogItemId) ?? null : null
          const itemName = item?.customName ?? catalogItem?.name ?? 'Item'
          const iconId = item ? resolveItemIconId(item, catalogItem) : null
          const equipped = item ? isItemEquipped(item.id, character.equipment) : false
          const isMovingSource = item?.id === movingItemId

          return (
            <button
              key={slotIndex}
              type="button"
              className={`rpg-bag-slot${item ? ' has-item' : ' is-empty'}${
                equipped ? ' is-equipped' : ''
              }${dragOverSlot === slotIndex ? ' is-drag-over' : ''}${
                movingItemId ? ' is-move-target' : ''
              }${isMovingSource ? ' is-moving-source' : ''}`}
              aria-label={
                item
                  ? `${itemName}${item.quantity > 1 ? ` (x${item.quantity})` : ''}, slot ${slotIndex + 1}`
                  : `Empty slot ${slotIndex + 1}`
              }
              title={item ? itemName : `Slot ${slotIndex + 1}`}
              draggable={Boolean(item)}
              onDragStart={(event) => {
                if (!item) return
                event.dataTransfer.setData('text/plain', item.id)
                event.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                if (dragOverSlot !== slotIndex) setDragOverSlot(slotIndex)
              }}
              onDragLeave={() => {
                if (dragOverSlot === slotIndex) setDragOverSlot(null)
              }}
              onDrop={(event) => {
                event.preventDefault()
                setDragOverSlot(null)
                const draggedId = event.dataTransfer.getData('text/plain')
                if (draggedId) {
                  onMoveOrStackItem(draggedId, slotIndex)
                }
              }}
              onClick={() => handleSlotClick(slotIndex, item)}
            >
              {item && iconId ? (
                <>
                  <RpgItemIcon iconId={iconId} className="rpg-slot-icon" />
                  {equipped && <span className="rpg-slot-equipped-dot" aria-hidden="true" />}
                  {item.quantity > 1 && (
                    <span className="rpg-slot-qty" aria-hidden="true">
                      {item.quantity}
                    </span>
                  )}
                </>
              ) : null}
            </button>
          )
        })}
      </div>

      {selectedItem && (
        <ItemDetailsPanel
          item={selectedItem}
          equipment={character.equipment}
          onClose={() => setSelectedItemId(null)}
          onAdjustQuantity={onAdjustQuantity}
          onConsume={onConsumeItem}
          onEquip={onEquipItem}
          onUnequip={onUnequipItem}
          onStartMove={(itemId) => setMovingItemId(itemId)}
          onRemove={onRemoveItem}
          onEditCustomItem={onEditCustomItem}
        />
      )}

      {showAddModal && (
        <AddItemModal
          onAddCatalogItem={onAddCatalogItem}
          onAddCustomItem={onAddCustomItem}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  )
}
