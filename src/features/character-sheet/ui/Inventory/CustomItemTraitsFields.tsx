import { useState } from 'react'
import { ABILITY_IDS, ITEM_BONUS_KEYS } from '../../domain/character'
import { WEAR_SLOT_IDS, wearSlotLabel } from '../../domain/equipmentSlots'
import type { EquipmentReference } from '../../rules/equipment/engine'
import { readImageAsWebp } from '../../services/imageUpload'
import { ITEM_BONUS_LABELS, type CustomItemStatsDraft } from './customItem'
import type { TraitsDraft } from './customTraits'
import { InventoryField } from './InventoryField'

const ITEM_IMAGE_MAX_SIDE = 256

export type CustomItemTraitsFieldsProps = {
  labelPrefix: string
  reference: EquipmentReference
  value: CustomItemStatsDraft
  onChange: (next: CustomItemStatsDraft) => void
}

const CheckList = ({
  legend,
  options,
  selected,
  onChange,
}: {
  legend: string
  options: readonly { id: string; name: string }[]
  selected: string[]
  onChange: (next: string[]) => void
}) => {
  return (
    <fieldset className="inv-checklist">
      <legend>{legend}</legend>
      {options.map(({ id, name }) => (
        <label key={id}>
          <input
            type="checkbox"
            checked={selected.includes(id)}
            onChange={(event) =>
              onChange(
                event.target.checked ? [...selected, id] : selected.filter((entry) => entry !== id),
              )
            }
          />
          {name}
        </label>
      ))}
    </fieldset>
  )
}

export const CustomItemTraitsFields = ({
  labelPrefix,
  reference,
  value,
  onChange,
}: CustomItemTraitsFieldsProps) => {
  const [imageError, setImageError] = useState<string | null>(null)
  const { traits, equipType } = value
  const patch = (changes: Partial<TraitsDraft>) =>
    onChange({ ...value, traits: { ...traits, ...changes } })

  const handleImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImageError(null)
    try {
      onChange({ ...value, imageDataUrl: await readImageAsWebp(file, ITEM_IMAGE_MAX_SIDE) })
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not read this image.')
    }
  }

  return (
    <>
      {equipType === 'accessory' && (
        <InventoryField label="Worn on">
          <select
            aria-label={`${labelPrefix} worn on`}
            value={traits.wearSlot}
            onChange={(event) => patch({ wearSlot: event.target.value as TraitsDraft['wearSlot'] })}
          >
            <option value="">Any extra slot</option>
            {WEAR_SLOT_IDS.map((slotId) => (
              <option key={slotId} value={slotId}>
                {wearSlotLabel(slotId)}
              </option>
            ))}
          </select>
        </InventoryField>
      )}
      {equipType === 'weapon' && (
        <div className="inv-stats-row">
          <InventoryField label="Weapon category">
            <select
              aria-label={`${labelPrefix} weapon category`}
              value={traits.weaponTraining}
              onChange={(event) =>
                patch({ weaponTraining: event.target.value as TraitsDraft['weaponTraining'] })
              }
            >
              <option value="">Not specified</option>
              <option value="simple">Simple</option>
              <option value="martial">Martial</option>
            </select>
          </InventoryField>
          <label className="inv-check">
            <input
              type="checkbox"
              checked={traits.twoHanded}
              onChange={(event) => patch({ twoHanded: event.target.checked })}
            />
            Two-handed
          </label>
        </div>
      )}
      <label className="inv-check">
        <input
          type="checkbox"
          checked={traits.requiresAttunement}
          onChange={(event) => patch({ requiresAttunement: event.target.checked })}
        />
        Requires attunement
      </label>

      <div className="inv-image-row">
        {value.imageDataUrl && <img src={value.imageDataUrl} alt="Item" />}
        <InventoryField label="Image (replaces the icon)">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={`${labelPrefix} image`}
            onChange={(event) => void handleImage(event)}
          />
        </InventoryField>
        {value.imageDataUrl && (
          <button
            type="button"
            className="sheet-chip-btn"
            onClick={() => onChange({ ...value, imageDataUrl: null })}
          >
            Remove image
          </button>
        )}
      </div>
      {imageError && (
        <p className="sheet-inline-error" role="alert">
          {imageError}
        </p>
      )}

      <details className="inv-more">
        <summary>Bonuses and effects</summary>
        <div className="inv-number-grid">
          {ITEM_BONUS_KEYS.filter(key => key !== 'initiative').map((key) => (
            <InventoryField key={key} label={ITEM_BONUS_LABELS[key]}>
              <input
                type="number"
                step={1}
                placeholder="0"
                aria-label={`${labelPrefix} bonus ${ITEM_BONUS_LABELS[key]}`}
                value={traits.bonuses[key] ?? ''}
                onChange={(event) =>
                  patch({ bonuses: { ...traits.bonuses, [key]: event.target.value } })
                }
              />
            </InventoryField>
          ))}
        </div>
        <InventoryField label="Effects">
          <textarea
            rows={2}
            aria-label={`${labelPrefix} effects`}
            placeholder="Once per day you can cast Misty Step."
            value={traits.effects}
            onChange={(event) => patch({ effects: event.target.value })}
          />
        </InventoryField>
      </details>

      <details className="inv-more">
        <summary>Requirements and restrictions</summary>
        <p className="inv-more-hint">
          These only show a warning. They never stop anyone from equipping the item.
        </p>
        <div className="inv-number-grid">
          <InventoryField label="Level">
            <input
              type="number"
              min={1}
              aria-label={`${labelPrefix} required level`}
              value={traits.minLevel}
              onChange={(event) => patch({ minLevel: event.target.value })}
            />
          </InventoryField>
          {ABILITY_IDS.map((ability) => (
            <InventoryField key={ability} label={ability.toUpperCase()}>
              <input
                type="number"
                min={1}
                max={30}
                aria-label={`${labelPrefix} required ${ability.toUpperCase()}`}
                value={traits.abilityRequirements[ability] ?? ''}
                onChange={(event) =>
                  patch({
                    abilityRequirements: {
                      ...traits.abilityRequirements,
                      [ability]: event.target.value,
                    },
                  })
                }
              />
            </InventoryField>
          ))}
        </div>
        <CheckList
          legend="Classes (none selected means any)"
          options={reference.classes}
          selected={traits.classIds}
          onChange={(classIds) => patch({ classIds })}
        />
        <CheckList
          legend="Species (none selected means any)"
          options={reference.species}
          selected={traits.speciesIds}
          onChange={(speciesIds) => patch({ speciesIds })}
        />
        <InventoryField label="Conflict group. Items with the same group conflict.">
          <input
            type="text"
            aria-label={`${labelPrefix} conflict group`}
            placeholder="Crown relics"
            value={traits.conflictTag}
            onChange={(event) => patch({ conflictTag: event.target.value })}
          />
        </InventoryField>
        <InventoryField label="Special restriction">
          <input
            type="text"
            aria-label={`${labelPrefix} special restriction`}
            placeholder="Only for those who swore the Moon Oath"
            value={traits.restriction}
            onChange={(event) => patch({ restriction: event.target.value })}
          />
        </InventoryField>
      </details>
    </>
  )
}
