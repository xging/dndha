import { useState, type FormEvent } from 'react'
import type { InventoryItemRecord } from '../../domain/character'
import type { EquipmentReference } from '../../rules/equipment/engine'
import {
  customItemStatsDraft,
  parseCustomItemStats,
  type CustomItemInput,
} from './customItem'
import { CustomItemStatsFields } from './CustomItemStatsFields'
import { RpgItemIcon } from './RpgIcons'
import { RPG_ICON_OPTIONS, type RpgIconId } from './rpgIconModel'
import { InventoryField } from './InventoryField'

type CustomItemEditFormProps = {
  item: InventoryItemRecord
  iconId: RpgIconId
  reference: EquipmentReference
  onSave: (updates: CustomItemInput) => void
  onCancel: () => void
}

export const CustomItemEditForm = ({
  item,
  iconId,
  reference,
  onSave,
  onCancel,
}: CustomItemEditFormProps) => {
  const [name, setName] = useState(item.customName ?? '')
  const [icon, setIcon] = useState<RpgIconId>(iconId)
  const [description, setDescription] = useState(item.description ?? '')
  const [quantity, setQuantity] = useState(item.quantity)
  const [stats, setStats] = useState(() => customItemStatsDraft(item))

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onSave({
      name: trimmed,
      iconId: icon,
      description: description.trim(),
      quantity: Math.max(1, quantity),
      ...parseCustomItemStats(stats),
    })
  }

  return (
    <form className="inv-custom-form" onSubmit={handleSubmit}>
      <InventoryField label="Name *">
        <input
          type="text"
          aria-label="Edit custom item name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </InventoryField>
      <div className="inv-field">
        <span>Icon</span>
        <div className="inv-icon-picker">
          {RPG_ICON_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              className={`inv-icon-option${icon === option.id ? ' is-selected' : ''}`}
              onClick={() => setIcon(option.id)}
            >
              <RpgItemIcon iconId={option.id} />
            </button>
          ))}
        </div>
      </div>
      <InventoryField label="Quantity">
        <input
          type="number"
          min={1}
          aria-label="Edit custom item quantity"
          value={quantity}
          onChange={(event) => {
            const value = Number.parseInt(event.target.value, 10)
            setQuantity(Number.isNaN(value) ? 1 : Math.max(1, value))
          }}
        />
      </InventoryField>
      <CustomItemStatsFields
        labelPrefix="Edit custom item"
        reference={reference}
        value={stats}
        onChange={setStats}
      />
      <InventoryField label="Description">
        <textarea
          rows={3}
          aria-label="Edit custom item description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </InventoryField>
      <div className="inv-details-actions">
        <button type="submit" className="sheet-btn">Save Changes</button>
        <button type="button" className="sheet-chip-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
