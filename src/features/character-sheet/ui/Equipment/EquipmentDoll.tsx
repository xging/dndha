import { useState, type ReactNode } from 'react'
import { attunedItemIds, isAttuned } from '../../domain/attunement'
import {
  EXTRA_SLOT_IDS,
  isExtraSlot,
  slotLabel,
  type EquipmentSlotId,
} from '../../domain/equipmentSlots'
import { itemName } from '../../domain/items'
import { ItemVisual } from '../Inventory/ItemVisual'
import { SlotGlyph } from './SlotGlyph'
import { EQUIPPED_DRAG_TYPE, type EquipmentController } from './useEquipment'
import './Equipment.css'

const LEFT_SLOTS: readonly EquipmentSlotId[] = ['head', 'neck', 'shoulders', 'cloak', 'chest', 'bracers']
const RIGHT_SLOTS: readonly EquipmentSlotId[] = ['hands', 'waist', 'legs', 'feet', 'ring-1', 'ring-2']

const MODE_LABELS = { standard: 'Standard', homebrew: 'Homebrew', free: 'Free' } as const

function EquipmentSlot({
  slotId,
  equipment,
}: {
  slotId: EquipmentSlotId
  equipment: EquipmentController
}) {
  const [dragOver, setDragOver] = useState(false)
  const { character } = equipment
  const itemId = character.equipment.slots[slotId]
  const item = itemId ? character.inventory.find((entry) => entry.id === itemId) : undefined
  const label = slotLabel(slotId)
  const name = item ? itemName(item) : null
  const attuned = item ? isAttuned(character, item.id) : false
  const hasWarnings = item ? equipment.violationsFor(item.id).length > 0 : false

  return (
    <div
      className={`equip-slot${item ? ' has-item' : ''}${hasWarnings ? ' has-warning' : ''}${dragOver ? ' is-drag-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        const draggedId = event.dataTransfer.getData('text/plain')
        if (draggedId) equipment.equip(draggedId, slotId)
      }}
    >
      <button
        type="button"
        className="equip-slot-btn"
        aria-label={`${label}: ${name ?? 'Empty'}${attuned ? ', attuned' : ''}`}
        title={`${label}: ${name ?? 'Empty'}`}
        draggable={Boolean(item)}
        onDragStart={(event) => {
          if (!item) return
          event.dataTransfer.setData('text/plain', item.id)
          event.dataTransfer.setData(EQUIPPED_DRAG_TYPE, item.id)
          event.dataTransfer.effectAllowed = 'move'
        }}
        onClick={() =>
          equipment.openDialog(item ? { type: 'item', itemId: item.id } : { type: 'slot', slotId })
        }
      >
        {item ? (
          <ItemVisual item={item} className="equip-item-visual" />
        ) : (
          <>
            <SlotGlyph slotId={slotId} />
            <span className="equip-slot-label">
              {isExtraSlot(slotId) ? slotId.slice('extra-'.length) : label}
            </span>
          </>
        )}
        {attuned && <span className="equip-attuned" aria-hidden="true" />}
      </button>
      {item && hasWarnings && (
        <button
          type="button"
          className="equip-warning-btn"
          aria-label={`Rule warnings for ${name}`}
          title="Rule warnings"
          onClick={() => equipment.openDialog({ type: 'warnings', itemId: item.id })}
        >
          !
        </button>
      )}
    </div>
  )
}

/** Fourteen body slots around the character. The parent decides the available height. */
export function EquipmentDoll({
  equipment,
  figure,
  controls,
}: {
  equipment: EquipmentController
  figure: ReactNode
  controls?: ReactNode
}) {
  const renderSlot = (slotId: EquipmentSlotId) => (
    <EquipmentSlot key={slotId} slotId={slotId} equipment={equipment} />
  )
  return (
    <div className="equip-stage" role="group" aria-label="Equipment">
      {figure}
      {controls && <div className="equip-controls">{controls}</div>}
      <div className="equip-col is-left">{LEFT_SLOTS.map(renderSlot)}</div>
      <div className="equip-col is-right">{RIGHT_SLOTS.map(renderSlot)}</div>
      <div className="equip-hands">
        {renderSlot('main-hand')}
        {renderSlot('off-hand')}
      </div>
    </div>
  )
}

export function ExtraSlots({ equipment }: { equipment: EquipmentController }) {
  return (
    <div className="equip-extras" role="group" aria-label="Extra slots">
      <p>Extra slots for artifacts, talismans, tattoos and anything else.</p>
      <div className="equip-extras-grid">
        {EXTRA_SLOT_IDS.map((slotId) => (
          <EquipmentSlot key={slotId} slotId={slotId} equipment={equipment} />
        ))}
      </div>
    </div>
  )
}

export function EquipmentBar({
  equipment,
  showExtras = false,
}: {
  equipment: EquipmentController
  showExtras?: boolean
}) {
  const { character, rules } = equipment
  const attunedCount = attunedItemIds(character).length
  const extraCount = EXTRA_SLOT_IDS.filter((slotId) => character.equipment.slots[slotId]).length
  return (
    <div className="equip-bar">
      {character.ruleset !== 'free' && <button
        type="button"
        className="equip-bar-btn"
        aria-label={`Equipment rules: ${MODE_LABELS[rules.mode]}`}
        onClick={() => equipment.openDialog({ type: 'settings' })}
      >
        Rules: <strong>{MODE_LABELS[rules.mode]}</strong>
      </button>}
      <span className="equip-bar-text">
        Attuned{' '}
        <strong>
          {attunedCount}
          {rules.attunementLimit === null ? '' : `/${rules.attunementLimit}`}
        </strong>
      </span>
      {showExtras && (
        <button
          type="button"
          className="equip-bar-btn"
          aria-label={`Extra slots, ${extraCount} of ${EXTRA_SLOT_IDS.length} used`}
          onClick={() => equipment.openDialog({ type: 'extras' })}
        >
          Extra{' '}
          <strong>
            {extraCount}/{EXTRA_SLOT_IDS.length}
          </strong>
        </button>
      )}
    </div>
  )
}
