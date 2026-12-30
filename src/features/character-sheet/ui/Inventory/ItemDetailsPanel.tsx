import { useState } from 'react'
import { getItem } from '../../compendium'
import type { InventoryItemRecord } from '../../domain/character'
import { useDialogEscape } from '../Equipment/useDialogEscape'
import { ItemEquipmentSection } from '../Equipment/ItemEquipmentSection'
import type { EquipmentController } from '../Equipment/useEquipment'
import {
  CUSTOM_EQUIP_TYPE_LABELS,
  itemStatDetails,
  type CustomItemInput,
} from './customItem'
import { CustomItemEditForm } from './CustomItemEditForm'
import { ItemVisual } from './ItemVisual'
import { resolveItemIconId } from './rpgIconModel'

export type ItemDetailsPanelProps = {
  item: InventoryItemRecord
  equipment: EquipmentController
  onClose: () => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onConsume: (itemId: string) => void
  onStartMove: (itemId: string) => void
  onRemove: (itemId: string) => void
  onEditCustomItem: (itemId: string, updates: CustomItemInput) => void
}

export const ItemDetailsPanel = ({
  item,
  equipment,
  onClose,
  onAdjustQuantity,
  onConsume,
  onStartMove,
  onRemove,
  onEditCustomItem,
}: ItemDetailsPanelProps) => {
  const catalogItem = item.catalogItemId ? getItem(item.catalogItemId) ?? null : null
  const name = item.customName ?? catalogItem?.name ?? 'Unknown Item'
  const iconId = resolveItemIconId(item, catalogItem)
  const isCustom = !item.catalogItemId

  const [editing, setEditing] = useState(false)
  const equipType = item.customEquipType ?? null

  useDialogEscape(onClose)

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
              <ItemVisual item={item} />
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
          <CustomItemEditForm
            item={item}
            iconId={iconId}
            reference={equipment.reference}
            onSave={(updates) => {
              onEditCustomItem(item.id, updates)
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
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

            <ItemEquipmentSection item={item} equipment={equipment} />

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
                  onClick={() => setEditing(true)}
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
