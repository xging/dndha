import { useState } from 'react'
import type { EquipmentReference } from '../../rules/equipment/engine'
import type { CustomItemInput } from './customItem'
import { CustomInventoryItemForm } from './CustomInventoryItemForm'
import { InventoryCatalogPicker } from './InventoryCatalogPicker'

export type AddItemModalProps = {
  reference: EquipmentReference
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: CustomItemInput) => void
  onClose: () => void
}

export const AddItemModal = ({
  reference,
  onAddCatalogItem,
  onAddCustomItem,
  onClose,
}: AddItemModalProps) => {
  const [mode, setMode] = useState<'catalog' | 'custom'>('catalog')

  const addCatalogItem = (catalogItemId: string) => {
    onAddCatalogItem(catalogItemId)
    onClose()
  }
  const addCustomItem = (item: CustomItemInput) => {
    onAddCustomItem(item)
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

        {mode === 'catalog'
          ? <InventoryCatalogPicker onAdd={addCatalogItem} />
          : <CustomInventoryItemForm reference={reference} onCreate={addCustomItem} />}
      </section>
    </div>
  )
}
