import { getItem } from '../../compendium'
import type { InventoryItemRecord } from '../../domain/character'
import { findEquippedSlot } from '../../domain/equipment'
import {
  EXTRA_SLOT_IDS,
  isExtraSlot,
  PRIMARY_SLOT_IDS,
  slotLabel,
  type EquipmentSlotId,
} from '../../domain/equipmentSlots'
import { itemName, resolveItemProfile } from '../../domain/items'
import type { EquipmentRulesMode } from '../../rules/equipment/config'
import {
  EQUIPMENT_CHECK_IDS,
  EQUIPMENT_CHECK_LABELS,
  type EquipmentCheckId,
} from '../../rules/equipment/types'
import { itemStatDetails } from '../Inventory/customItem'
import { InventoryField } from '../Inventory/InventoryField'
import { ItemVisual } from '../Inventory/ItemVisual'
import { EquipmentDialog } from './EquipmentDialog'
import { ExtraSlots } from './EquipmentDoll'
import { ItemEquipmentSection, ViolationList } from './ItemEquipmentSection'
import type { EquipmentController } from './useEquipment'

const MODES: readonly { id: EquipmentRulesMode; label: string; description: string }[] = [
  { id: 'standard', label: 'Standard', description: 'All checks of the rules edition. You can ignore any warning.' },
  { id: 'homebrew', label: 'Homebrew', description: 'Choose which checks your table uses.' },
  { id: 'free', label: 'Free', description: 'No rule checks and no warnings.' },
]

const SlotDialog = ({ slotId, equipment }: { slotId: EquipmentSlotId; equipment: EquipmentController }) => {
  const { character } = equipment
  const fits = (item: InventoryItemRecord) => {
    const { slots } = resolveItemProfile(item)
    return isExtraSlot(slotId) ? slots.length === 0 : slots.includes(slotId)
  }
  const fitting = character.inventory.filter(fits)
  const others = character.inventory.filter((item) => !fits(item))

  const renderItem = (item: InventoryItemRecord) => {
    const equippedIn = findEquippedSlot(character.equipment, item.id)
    return (
      <li key={item.id}>
        <button
          type="button"
          className="equip-option"
          onClick={() => equipment.equip(item.id, slotId)}
        >
          <ItemVisual item={item} className="equip-option-visual" />
          <span>{itemName(item)}</span>
          {equippedIn && <small>{slotLabel(equippedIn)}</small>}
        </button>
      </li>
    )
  }

  return (
    <EquipmentDialog title={slotLabel(slotId)} subtitle="Choose an item" onClose={equipment.closeDialog}>
      {fitting.length > 0 ? (
        <ul className="equip-options">{fitting.map(renderItem)}</ul>
      ) : (
        <p className="inv-details-desc">
          {character.inventory.length === 0
            ? 'Your bag is empty. Add items in the inventory first.'
            : 'Nothing in your bag is made for this slot.'}
        </p>
      )}
      {others.length > 0 && (
        <details className="inv-more">
          <summary>Other items ({others.length})</summary>
          <ul className="equip-options">{others.map(renderItem)}</ul>
        </details>
      )}
    </EquipmentDialog>
  )
}

const ChooseSlotDialog = ({
  item,
  equipment,
}: {
  item: InventoryItemRecord
  equipment: EquipmentController
}) => {
  const { character } = equipment
  const { slots: fitting } = resolveItemProfile(item)
  const renderSlot = (slotId: EquipmentSlotId) => {
    const occupantId = character.equipment.slots[slotId]
    const occupant = character.inventory.find((entry) => entry.id === occupantId)
    return (
      <li key={slotId}>
        <button
          type="button"
          className="equip-option"
          disabled={occupantId === item.id}
          onClick={() => equipment.equip(item.id, slotId)}
        >
          <span>{slotLabel(slotId)}</span>
          <small>
            {occupantId === item.id ? 'Current' : occupant ? `Replaces ${itemName(occupant)}` : 'Empty'}
          </small>
        </button>
      </li>
    )
  }
  return (
    <EquipmentDialog title={`Slot for ${itemName(item)}`} onClose={equipment.closeDialog}>
      {fitting.length > 0 && <ul className="equip-options">{fitting.map(renderSlot)}</ul>}
      <details className="inv-more" open={fitting.length === 0}>
        <summary>Extra slots</summary>
        <ul className="equip-options is-grid">{EXTRA_SLOT_IDS.map(renderSlot)}</ul>
      </details>
      <details className="inv-more">
        <summary>Other body slots</summary>
        <ul className="equip-options is-grid">
          {PRIMARY_SLOT_IDS.filter((slotId) => !fitting.includes(slotId)).map(renderSlot)}
        </ul>
      </details>
    </EquipmentDialog>
  )
}

const ItemDialog = ({ item, equipment }: { item: InventoryItemRecord; equipment: EquipmentController }) => {
  const catalogItem = item.catalogItemId ? (getItem(item.catalogItemId) ?? null) : null
  const slotId = findEquippedSlot(equipment.character.equipment, item.id)
  const stats = itemStatDetails(item, catalogItem)
  return (
    <EquipmentDialog
      title={itemName(item)}
      subtitle={catalogItem ? `${catalogItem.category} · ${catalogItem.type}` : 'Custom Item'}
      onClose={equipment.closeDialog}
    >
      <p className="inv-details-desc">
        {item.description ?? catalogItem?.description ?? 'No description provided.'}
      </p>
      {stats.length > 0 && (
        <dl className="inv-details-meta">
          {stats.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <ItemEquipmentSection item={item} equipment={equipment} />
      {slotId && (
        <button
          type="button"
          className="sheet-chip-btn"
          onClick={() => equipment.openDialog({ type: 'slot', slotId })}
        >
          Replace with another item
        </button>
      )}
    </EquipmentDialog>
  )
}

const WarningsDialog = ({ item, equipment }: { item: InventoryItemRecord; equipment: EquipmentController }) => {
  const violations = equipment.violationsFor(item.id)
  return (
    <EquipmentDialog title={`Warnings: ${itemName(item)}`} onClose={equipment.closeDialog}>
      {violations.length > 0 ? (
        <ViolationList
          violations={violations}
          onMute={equipment.config.mode === 'homebrew' ? equipment.muteWarning : undefined}
        />
      ) : (
        <p className="inv-details-desc">No active warnings.</p>
      )}
      <p className="inv-more-hint">
        For information only. The app does not apply these penalties to your character.
      </p>
    </EquipmentDialog>
  )
}

const SettingsDialog = ({ equipment }: { equipment: EquipmentController }) => {
  const { config, rules, character } = equipment
  const { homebrew } = config
  const patchHomebrew = (changes: Partial<typeof homebrew>) =>
    equipment.setRules({ ...config, homebrew: { ...homebrew, ...changes } })
  const muted = homebrew.mutedWarnings.flatMap((key) => {
    const [itemId, checkId] = key.split(':')
    const item = character.inventory.find((entry) => entry.id === itemId)
    return item
      ? [{ key, label: `${itemName(item)}: ${EQUIPMENT_CHECK_LABELS[checkId as EquipmentCheckId]}` }]
      : []
  })

  return (
    <EquipmentDialog
      title="Equipment rules"
      subtitle={`Edition: ${rules.ruleset.label}`}
      onClose={equipment.closeDialog}
    >
      <fieldset className="equip-modes">
        <legend className="short-sr-only">Rules mode</legend>
        {MODES.map((mode) => (
          <label key={mode.id} className="equip-mode">
            <input
              type="radio"
              name="equipment-rules-mode"
              aria-label={mode.label}
              checked={config.mode === mode.id}
              onChange={() => equipment.setRules({ ...config, mode: mode.id })}
            />
            <span>
              <strong>{mode.label}</strong>
              <small>{mode.description}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="inv-more-hint">Changing the mode never unequips anything.</p>

      {config.mode === 'homebrew' && (
        <>
          <InventoryField label="Attunement limit">
            <input
              type="number"
              min={0}
              aria-label="Attunement limit"
              placeholder={String(rules.ruleset.attunementLimit)}
              value={homebrew.attunementLimit ?? ''}
              onChange={(event) => {
                const value = Number.parseInt(event.target.value, 10)
                patchHomebrew({ attunementLimit: Number.isNaN(value) ? null : Math.max(0, value) })
              }}
            />
          </InventoryField>
          <fieldset className="inv-checklist">
            <legend>Checks</legend>
            {EQUIPMENT_CHECK_IDS.filter((checkId) => rules.ruleset.checks[checkId]).map((checkId) => (
              <label key={checkId}>
                <input
                  type="checkbox"
                  checked={!homebrew.disabledChecks.includes(checkId)}
                  onChange={(event) =>
                    patchHomebrew({
                      disabledChecks: event.target.checked
                        ? homebrew.disabledChecks.filter((entry) => entry !== checkId)
                        : [...homebrew.disabledChecks, checkId],
                    })
                  }
                />
                {EQUIPMENT_CHECK_LABELS[checkId]}
              </label>
            ))}
          </fieldset>
          {muted.length > 0 && (
            <div className="equip-muted">
              <strong>Muted warnings</strong>
              <ul>
                {muted.map(({ key, label }) => (
                  <li key={key}>
                    <span>{label}</span>
                    <button
                      type="button"
                      className="sheet-chip-btn"
                      aria-label={`Restore warning ${label}`}
                      onClick={() =>
                        patchHomebrew({
                          mutedWarnings: homebrew.mutedWarnings.filter((entry) => entry !== key),
                        })
                      }
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </EquipmentDialog>
  )
}

const ActiveDialog = ({ equipment }: { equipment: EquipmentController }) => {
  const { dialog, character } = equipment
  if (!dialog) return null
  if (dialog.type === 'settings') return <SettingsDialog equipment={equipment} />
  if (dialog.type === 'slot') return <SlotDialog slotId={dialog.slotId} equipment={equipment} />
  if (dialog.type === 'extras') {
    return (
      <EquipmentDialog title="Extra slots" onClose={equipment.closeDialog}>
        <ExtraSlots equipment={equipment} />
      </EquipmentDialog>
    )
  }
  const item = character.inventory.find((entry) => entry.id === dialog.itemId)
  if (!item) return null
  if (dialog.type === 'choose-slot') return <ChooseSlotDialog item={item} equipment={equipment} />
  if (dialog.type === 'warnings') return <WarningsDialog item={item} equipment={equipment} />
  return <ItemDialog item={item} equipment={equipment} />
}

/** Rendered once at the root of the sheet, above the bag's own dialogs. */
export const EquipmentDialogs = ({ equipment }: { equipment: EquipmentController }) => {
  const { pending, dialog } = equipment
  return (
    <>
      <ActiveDialog key={JSON.stringify(dialog)} equipment={equipment} />
      {pending && (
        <EquipmentDialog
          role="alertdialog"
          title={pending.itemName}
          subtitle="This goes against the rules. You can still do it."
          onClose={equipment.cancelPending}
        >
          <ViolationList violations={pending.violations} changedItemName={pending.itemName} />
          <p className="inv-more-hint">No penalties are applied automatically.</p>
          <div className="inv-details-actions equip-confirm">
            <button type="button" className="sheet-btn" onClick={equipment.confirmPending}>
              {pending.confirmLabel}
            </button>
            <button type="button" className="sheet-chip-btn" onClick={equipment.cancelPending}>
              Cancel
            </button>
          </div>
        </EquipmentDialog>
      )}
    </>
  )
}
