import { useState } from 'react'
import { ITEMS, type ItemCategory } from '../../compendium'
import { EMPTY_CUSTOM_ITEM_STATS, parseCustomItemStats, type CustomItemInput } from './customItem'
import type { EquipmentReference } from '../../rules/equipment/engine'
import { CustomItemStatsFields } from './CustomItemStatsFields'
import { RPG_ICON_OPTIONS, RpgItemIcon, resolveItemIconId, type RpgIconId } from './RpgIcons'

const CATEGORIES: readonly ('All' | ItemCategory)[] = [
  'All',
  'Weapons',
  'Armor',
  'Consumables',
  'Adventuring Gear',
  'Tools',
  'Magic Items',
]

export type AddItemModalProps = {
  reference: EquipmentReference
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: CustomItemInput) => void
  onClose: () => void
}

export function AddItemModal({
  reference,
  onAddCatalogItem,
  onAddCustomItem,
  onClose,
}: AddItemModalProps) {
  const [mode, setMode] = useState<'catalog' | 'custom'>('catalog')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | ItemCategory>('All')

  const [customName, setCustomName] = useState('')
  const [customIcon, setCustomIcon] = useState<RpgIconId>('misc')
  const [customDescription, setCustomDescription] = useState('')
  const [customQuantity, setCustomQuantity] = useState(1)
  const [customStats, setCustomStats] = useState(EMPTY_CUSTOM_ITEM_STATS)

  const filteredItems = ITEMS.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q)
    return matchesCategory && matchesQuery
  })

  const handleCreateCustom = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = customName.trim()
    if (!trimmed) return
    onAddCustomItem({
      name: trimmed,
      iconId: customIcon,
      description: customDescription.trim(),
      quantity: Math.max(1, customQuantity),
      ...parseCustomItemStats(customStats),
    })
    onClose()
  }

  return (
    <div
      className="inv-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="inv-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Add inventory item"
      >
        <div className="inv-modal-head">
          <h3>Add Item</h3>
          <button
            type="button"
            className="sheet-chip-btn"
            aria-label="Close add item modal"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="inv-modal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'catalog'}
            className={`inv-modal-tab${mode === 'catalog' ? ' is-active' : ''}`}
            onClick={() => setMode('catalog')}
          >
            SRD Catalog
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'custom'}
            className={`inv-modal-tab${mode === 'custom' ? ' is-active' : ''}`}
            onClick={() => setMode('custom')}
          >
            Custom Item
          </button>
        </div>

        {mode === 'catalog' ? (
          <div className="inv-catalog-pane">
            <div className="inv-catalog-filters">
              <input
                type="search"
                aria-label="Search catalog items"
                placeholder="Search items..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(event) => setCategory(event.target.value as 'All' | ItemCategory)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <ul className="inv-catalog-list">
              {filteredItems.map((item) => {
                const iconId = resolveItemIconId(
                  {
                    id: item.id,
                    catalogItemId: item.id,
                    customName: null,
                    description: null,
                    quantity: 1,
                    slotIndex: null,
                  },
                  item,
                )
                return (
                  <li key={item.id} className="inv-catalog-row">
                    <span className="inv-catalog-icon">
                      <RpgItemIcon iconId={iconId} />
                    </span>
                    <div className="inv-catalog-meta">
                      <strong>{item.name}</strong>
                      <span>
                        {item.category} · {item.cost}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="sheet-chip-btn"
                      aria-label={`Add ${item.name}`}
                      onClick={() => {
                        onAddCatalogItem(item.id)
                        onClose()
                      }}
                    >
                      + Add
                    </button>
                  </li>
                )
              })}
              {filteredItems.length === 0 && (
                <li className="inv-catalog-empty">No items match your search.</li>
              )}
            </ul>
          </div>
        ) : (
          <form className="inv-custom-form" onSubmit={handleCreateCustom}>
            <label className="inv-field">
              <span>Name *</span>
              <input
                type="text"
                aria-label="Custom item name"
                placeholder="e.g. Sunstone Amulet"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                required
              />
            </label>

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

            <label className="inv-field">
              <span>Quantity</span>
              <input
                type="number"
                min={1}
                aria-label="Custom item quantity"
                value={customQuantity}
                onChange={(event) => {
                  const val = Number.parseInt(event.target.value, 10)
                  setCustomQuantity(Number.isNaN(val) ? 1 : Math.max(1, val))
                }}
              />
            </label>

            <CustomItemStatsFields
              labelPrefix="Custom item"
              reference={reference}
              value={customStats}
              onChange={setCustomStats}
            />

            <label className="inv-field">
              <span>Description</span>
              <textarea
                rows={3}
                aria-label="Custom item description"
                placeholder="Notes, effects, or lore..."
                value={customDescription}
                onChange={(event) => setCustomDescription(event.target.value)}
              />
            </label>

            <button type="submit" className="sheet-btn inv-custom-submit">
              Create Item
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
