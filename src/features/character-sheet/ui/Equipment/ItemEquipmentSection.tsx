import { isAttuned } from '../../domain/attunement'
import type { InventoryItemRecord } from '../../domain/character'
import { findEquippedSlot } from '../../domain/equipment'
import { slotLabel } from '../../domain/equipmentSlots'
import { itemName, resolveItemProfile } from '../../domain/items'
import type { RuleViolation } from '../../rules/equipment/types'
import type { EquipmentController } from './useEquipment'

export const ViolationList = ({
  violations,
  changedItemName,
  onMute,
}: {
  violations: readonly RuleViolation[]
  /** Names the item only where a warning concerns a different one. */
  changedItemName?: string
  onMute?: (key: string) => void
}) => {
  return (
    <ul className="equip-violations">
      {violations.map((violation) => (
        <li key={violation.key}>
          {changedItemName !== undefined && violation.itemName !== changedItemName && (
            <strong>{violation.itemName}</strong>
          )}
          <p>{violation.reason}</p>
          <p className="equip-consequence">By the rules: {violation.consequence}</p>
          {onMute && (
            <button type="button" className="sheet-chip-btn" onClick={() => onMute(violation.key)}>
              Mute this warning
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Equipment state and actions of one item, shared by the bag and the equipment slots. */
export const ItemEquipmentSection = ({
  item,
  equipment,
}: {
  item: InventoryItemRecord
  equipment: EquipmentController
}) => {
  const slotId = findEquippedSlot(equipment.character.equipment, item.id)
  const attuned = isAttuned(equipment.character, item.id)
  const violations = equipment.violationsFor(item.id)
  const { effects, requiresAttunement } = resolveItemProfile(item)

  return (
    <div className="equip-section">
      {effects && (
        <p className="inv-details-desc">
          <strong>Effects:</strong> {effects}
        </p>
      )}
      {violations.length > 0 && (
        <ViolationList
          violations={violations}
          onMute={equipment.config.mode === 'homebrew' ? equipment.muteWarning : undefined}
        />
      )}
      <div className="equip-toggles">
        <label className="inv-check">
          <input
            type="checkbox"
            checked={attuned}
            onChange={() => equipment.toggleAttunement(item.id)}
          />
          Attuned{requiresAttunement ? ' (required)' : ''}
        </label>
        <label className="inv-check">
          <input
            type="checkbox"
            checked={!item.bonusesDisabled}
            onChange={() => equipment.toggleBonuses(item.id)}
          />
          Apply bonuses while equipped
        </label>
      </div>
      <div className="inv-details-actions">
        {slotId ? (
          <>
            <button type="button" className="sheet-btn" onClick={() => equipment.unequip(item.id)}>
              Unequip
            </button>
            <button
              type="button"
              className="sheet-chip-btn"
              onClick={() => equipment.openDialog({ type: 'choose-slot', itemId: item.id })}
            >
              Change slot
            </button>
            <span className="equip-where">Equipped: {slotLabel(slotId)}</span>
          </>
        ) : (
          <>
            <button
              type="button"
              className="sheet-btn"
              aria-label={`Equip ${itemName(item)}`}
              onClick={() => equipment.quickEquip(item.id)}
            >
              Equip
            </button>
            <button
              type="button"
              className="sheet-chip-btn"
              onClick={() => equipment.openDialog({ type: 'choose-slot', itemId: item.id })}
            >
              Choose slot
            </button>
          </>
        )}
      </div>
    </div>
  )
}
