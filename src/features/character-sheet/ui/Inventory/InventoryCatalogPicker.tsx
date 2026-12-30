import { useState } from 'react'
import { ITEMS, type ItemCategory } from '../../compendium'
import { RpgItemIcon } from './RpgIcons'
import { resolveItemIconId } from './rpgIconModel'

const CATEGORIES: readonly ('All' | ItemCategory)[] = [
  'All',
  'Weapons',
  'Armor',
  'Consumables',
  'Adventuring Gear',
  'Tools',
  'Magic Items',
]

type Props = {
  onAdd: (catalogItemId: string) => void
}

export const InventoryCatalogPicker = ({ onAdd }: Props) => {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | ItemCategory>('All')
  const normalizedQuery = query.trim().toLowerCase()
  const filteredItems = ITEMS.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category
    const matchesQuery =
      !normalizedQuery ||
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.type.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesQuery
  })

  return (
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
          const iconId = resolveItemIconId({
            id: item.id,
            catalogItemId: item.id,
            customName: null,
            description: null,
            quantity: 1,
            slotIndex: null,
          }, item)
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
                onClick={() => onAdd(item.id)}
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
  )
}
