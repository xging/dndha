import { useState } from 'react'
import { ABILITY_IDS, ITEM_BONUS_KEYS } from '../../domain/character'
import { WEAR_SLOT_IDS, wearSlotLabel } from '../../domain/equipmentSlots'
import type { EquipmentReference } from '../../rules/equipment/engine'
import { readImageAsWebp } from '../../services/imageUpload'
import { ITEM_BONUS_LABELS, type CustomItemStatsDraft } from './customItem'
import type { TraitsDraft } from './customTraits'

const ITEM_IMAGE_MAX_SIDE = 256

export type CustomItemTraitsFieldsProps = {
  labelPrefix: string
  reference: EquipmentReference
  value: CustomItemStatsDraft
  onChange: (next: CustomItemStatsDraft) => void
}

function CheckList({
  legend,
  options,
  selected,
  onChange,
}: {
  legend: string
  options: readonly { id: string; name: string }[]
  selected: string[]
  onChange: (next: string[]) => void
}) {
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

export function CustomItemTraitsFields({
  labelPrefix,
  reference,
  value,
  onChange,
}: CustomItemTraitsFieldsProps) {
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
        <label className="inv-field">
          <span>Worn on</span>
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
        </label>
      )}
      {equipType === 'weapon' && (
        <div className="inv-stats-row">
          <label className="inv-field">
            <span>Weapon category</span>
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
          </label>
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
        <label className="inv-field">
          <span>Image (replaces the icon)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={`${labelPrefix} image`}
            onChange={(event) => void handleImage(event)}
          />
        </label>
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
            <label className="inv-field" key={key}>
              <span>{ITEM_BONUS_LABELS[key]}</span>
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
            </label>
          ))}
        </div>
        <label className="inv-field">
          <span>Effects</span>
          <textarea
            rows={2}
            aria-label={`${labelPrefix} effects`}
            placeholder="Once per day you can cast Misty Step."
            value={traits.effects}
            onChange={(event) => patch({ effects: event.target.value })}
          />
        </label>
      </details>

      <details className="inv-more">
        <summary>Requirements and restrictions</summary>
        <p className="inv-more-hint">
          These only show a warning. They never stop anyone from equipping the item.
        </p>
        <div className="inv-number-grid">
          <label className="inv-field">
            <span>Level</span>
            <input
              type="number"
              min={1}
              aria-label={`${labelPrefix} required level`}
              value={traits.minLevel}
              onChange={(event) => patch({ minLevel: event.target.value })}
            />
          </label>
          {ABILITY_IDS.map((ability) => (
            <label className="inv-field" key={ability}>
              <span>{ability.toUpperCase()}</span>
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
            </label>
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
        <label className="inv-field">
          <span>Conflict group. Items with the same group conflict.</span>
          <input
            type="text"
            aria-label={`${labelPrefix} conflict group`}
            placeholder="Crown relics"
            value={traits.conflictTag}
            onChange={(event) => patch({ conflictTag: event.target.value })}
          />
        </label>
        <label className="inv-field">
          <span>Special restriction</span>
          <input
            type="text"
            aria-label={`${labelPrefix} special restriction`}
            placeholder="Only for those who swore the Moon Oath"
            value={traits.restriction}
            onChange={(event) => patch({ restriction: event.target.value })}
          />
        </label>
      </details>
    </>
  )
}
