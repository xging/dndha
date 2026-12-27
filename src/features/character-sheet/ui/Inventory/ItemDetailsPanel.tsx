import { useEffect, useState } from 'react'
import { getItem } from '../../compendium'
import type { EquipmentRecord, InventoryItemRecord } from '../../domain/character'
import {
  CUSTOM_EQUIP_TYPE_LABELS,
  customItemStatsDraft,
  itemStatDetails,
  parseCustomItemStats,
  type CustomItemInput,
} from './customItem'
import { CustomItemStatsFields } from './CustomItemStatsFields'
import { RPG_ICON_OPTIONS, RpgItemIcon, resolveItemIconId, type RpgIconId } from './RpgIcons'

export type ItemDetailsPanelProps = {
  item: InventoryItemRecord
  equipment: EquipmentRecord
  onClose: () => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onConsume: (itemId: string) => void
  onEquip: (itemId: string, slot?: 'main' | 'off' | 'accessory') => void
  onUnequip: (slot: keyof EquipmentRecord | 'accessory', itemId?: string) => void
  onStartMove: (itemId: string) => void
  onRemove: (itemId: string) => void
  onEditCustomItem: (itemId: string, updates: CustomItemInput) => void
}

export function ItemDetailsPanel({
  item,
  equipment,
  onClose,
  onAdjustQuantity,
  onConsume,
  onEquip,
  onUnequip,
  onStartMove,
  onRemove,
  onEditCustomItem,
}: ItemDetailsPanelProps) {
  const catalogItem = item.catalogItemId ? getItem(item.catalogItemId) ?? null : null
  const name = item.customName ?? catalogItem?.name ?? 'Unknown Item'
  const iconId = resolveItemIconId(item, catalogItem)
  const isCustom = !item.catalogItemId

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(item.customName ?? '')
  const [editIcon, setEditIcon] = useState<RpgIconId>(iconId)
  const [editDesc, setEditDesc] = useState(item.description ?? '')
  const [editQty, setEditQty] = useState(item.quantity)
  const [editStats, setEditStats] = useState(() => customItemStatsDraft(item))

  const equipType = item.customEquipType ?? null
  const isWeapon = catalogItem ? catalogItem.category === 'Weapons' : equipType === 'weapon'
  const isAccessory = catalogItem
    ? catalogItem.category !== 'Weapons' && catalogItem.category !== 'Armor'
    : equipType === 'accessory'
  const isArmor = catalogItem
    ? catalogItem.category === 'Armor'
    : equipType !== null && !isWeapon && !isAccessory

  // Reload the form on every open: quantity may have changed since the panel mounted,
  // and a cancelled edit must not come back.
  const startEditing = () => {
    setEditName(item.customName ?? '')
    setEditIcon(iconId)
    setEditDesc(item.description ?? '')
    setEditQty(item.quantity)
    setEditStats(customItemStatsDraft(item))
    setEditing(true)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const equippedSlot: keyof EquipmentRecord | 'accessory' | null =
    equipment.mainHandItemInstanceId === item.id
      ? 'mainHandItemInstanceId'
      : equipment.offHandItemInstanceId === item.id
        ? 'offHandItemInstanceId'
        : equipment.armorItemInstanceId === item.id
          ? 'armorItemInstanceId'
          : equipment.shieldItemInstanceId === item.id
            ? 'shieldItemInstanceId'
            : equipment.accessoryItemInstanceIds.includes(item.id)
              ? 'accessory'
              : null

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = editName.trim()
    if (!trimmed) return
    onEditCustomItem(item.id, {
      name: trimmed,
      iconId: editIcon,
      description: editDesc.trim(),
      quantity: Math.max(1, editQty),
      ...parseCustomItemStats(editStats),
    })
    setEditing(false)
  }

  return (
    <div
      className="inv-sheet-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="inv-details-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Item details: ${name}`}
      >
        <div className="inv-details-head">
          <div className="inv-details-title-row">
            <span className="inv-details-icon">
              <RpgItemIcon iconId={iconId} />
            </span>
            <div>
              <h3>{name}</h3>
              <p className="inv-details-subtitle">
                {catalogItem
                  ? `${catalogItem.category} · ${catalogItem.type}`
                  : `Custom Item${equipType ? ` · ${CUSTOM_EQUIP_TYPE_LABELS[equipType]}` : ''}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="sheet-chip-btn"
            aria-label="Close item details"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {editing ? (
          <form className="inv-custom-form" onSubmit={handleSaveEdit}>
            <label className="inv-field">
              <span>Name *</span>
              <input
                type="text"
                aria-label="Edit custom item name"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                required
              />
            </label>
            <div className="inv-field">
              <span>Icon</span>
              <div className="inv-icon-picker">
                {RPG_ICON_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={option.label}
                    className={`inv-icon-option${editIcon === option.id ? ' is-selected' : ''}`}
                    onClick={() => setEditIcon(option.id)}
                  >
                    <RpgItemIcon iconId={option.id} />
                  </button>
                ))}
              </div>
            </div>
            <label className="inv-field">
              <span>Quantity</span>
              <input
                type="number"
                min={1}
                aria-label="Edit custom item quantity"
                value={editQty}
                onChange={(event) => {
                  const val = Number.parseInt(event.target.value, 10)
                  setEditQty(Number.isNaN(val) ? 1 : Math.max(1, val))
                }}
              />
            </label>
            <CustomItemStatsFields
              labelPrefix="Edit custom item"
              value={editStats}
              onChange={setEditStats}
            />
            <label className="inv-field">
              <span>Description</span>
              <textarea
                rows={3}
                aria-label="Edit custom item description"
                value={editDesc}
                onChange={(event) => setEditDesc(event.target.value)}
              />
            </label>
            <div className="inv-details-actions">
              <button type="submit" className="sheet-btn">
                Save Changes
              </button>
              <button type="button" className="sheet-chip-btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p className="inv-details-desc">
              {item.description ?? catalogItem?.description ?? 'No description provided.'}
            </p>

            <dl className="inv-details-meta">
              <div>
                <dt>Quantity</dt>
                <dd>{item.quantity}</dd>
              </div>
              {itemStatDetails(item, catalogItem).map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            <div className="inv-details-qty">
              <span>Quantity</span>
              <div className="sheet-feature-uses">
                <button
                  type="button"
                  className="sheet-chip-btn"
                  aria-label={`Decrease quantity of ${name}`}
                  onClick={() => {
                    onAdjustQuantity(item.id, -1)
                    if (item.quantity <= 1) onClose()
                  }}
                >
                  −
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  className="sheet-chip-btn"
                  aria-label={`Increase quantity of ${name}`}
                  onClick={() => onAdjustQuantity(item.id, 1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className="inv-details-actions">
              {(catalogItem?.category === 'Consumables' || catalogItem?.category === 'Potions') && (
                <button
                  type="button"
                  className="sheet-chip-btn is-heal"
                  aria-label={`Use ${name}`}
                  onClick={() => {
                    onConsume(item.id)
                    if (item.quantity <= 1) onClose()
                  }}
                >
                  Use
                </button>
              )}

              {equippedSlot ? (
                <button
                  type="button"
                  className="sheet-chip-btn"
                  onClick={() => onUnequip(equippedSlot, item.id)}
                >
                  Unequip
                </button>
              ) : (
                <>
                  {isWeapon && (
                    <>
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        onClick={() => onEquip(item.id, 'main')}
                      >
                        Equip Main
                      </button>
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        onClick={() => onEquip(item.id, 'off')}
                      >
                        Equip Off
                      </button>
                    </>
                  )}
                  {isArmor && (
                    <button
                      type="button"
                      className="sheet-chip-btn"
                      onClick={() => onEquip(item.id)}
                    >
                      Equip
                    </button>
                  )}
                  {isAccessory && (
                    <button
                      type="button"
                      className="sheet-chip-btn"
                      onClick={() => onEquip(item.id, 'accessory')}
                    >
                      Accessory
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                className="sheet-chip-btn"
                onClick={() => {
                  onStartMove(item.id)
                  onClose()
                }}
              >
                Move
              </button>

              {isCustom && (
                <button
                  type="button"
                  className="sheet-chip-btn"
                  onClick={startEditing}
                >
                  Edit
                </button>
              )}

              <button
                type="button"
                className="sheet-chip-btn is-danger"
                aria-label={`Remove ${name}`}
                onClick={() => {
                  onRemove(item.id)
                  onClose()
                }}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
