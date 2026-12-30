import { useState, type FormEvent } from 'react'
import { EMPTY_CUSTOM_ITEM_STATS, parseCustomItemStats, type CustomItemInput } from './customItem'
import type { EquipmentReference } from '../../rules/equipment/engine'
import { CustomItemStatsFields } from './CustomItemStatsFields'
import { RpgItemIcon } from './RpgIcons'
import { RPG_ICON_OPTIONS, type RpgIconId } from './rpgIconModel'
import { InventoryField } from './InventoryField'

type Props = {
  reference: EquipmentReference
  onCreate: (input: CustomItemInput) => void
}

export const CustomInventoryItemForm = ({ reference, onCreate }: Props) => {
  const [customName, setCustomName] = useState('')
  const [customIcon, setCustomIcon] = useState<RpgIconId>('misc')
  const [customDescription, setCustomDescription] = useState('')
  const [customQuantity, setCustomQuantity] = useState(1)
  const [customStats, setCustomStats] = useState(EMPTY_CUSTOM_ITEM_STATS)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = customName.trim()
    if (!name) return
    onCreate({
      name,
      iconId: customIcon,
      description: customDescription.trim(),
      quantity: Math.max(1, customQuantity),
      ...parseCustomItemStats(customStats),
    })
  }

  return (
    <form className="inv-custom-form" onSubmit={handleSubmit}>
      <InventoryField label="Name *">
        <input
          type="text"
          aria-label="Custom item name"
          placeholder="e.g. Sunstone Amulet"
          value={customName}
          onChange={(event) => setCustomName(event.target.value)}
          required
        />
      </InventoryField>

      <div className="inv-field">
        <span>Icon</span>
        <div className="inv-icon-picker" role="radiogroup" aria-label="Custom item icon">
          {RPG_ICON_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={customIcon === option.id}
              aria-label={option.label}
              title={option.label}
              className={`inv-icon-option${customIcon === option.id ? ' is-selected' : ''}`}
              onClick={() => setCustomIcon(option.id)}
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
          aria-label="Custom item quantity"
          value={customQuantity}
          onChange={(event) => {
            const value = Number.parseInt(event.target.value, 10)
            setCustomQuantity(Number.isNaN(value) ? 1 : Math.max(1, value))
          }}
        />
      </InventoryField>

      <CustomItemStatsFields
        labelPrefix="Custom item"
        reference={reference}
        value={customStats}
        onChange={setCustomStats}
      />

      <InventoryField label="Description">
        <textarea
          rows={3}
          aria-label="Custom item description"
          placeholder="Notes, effects, or lore..."
          value={customDescription}
          onChange={(event) => setCustomDescription(event.target.value)}
        />
      </InventoryField>

      <button type="submit" className="sheet-btn inv-custom-submit">
        Create Item
      </button>
    </form>
  )
}
