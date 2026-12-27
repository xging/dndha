import type { CustomEquipType } from '../../domain/character'
import { DEFAULT_CUSTOM_ARMOR_CLASS } from '../../domain/items'
import type { EquipmentReference } from '../../rules/equipment/engine'
import { CUSTOM_EQUIP_TYPE_LABELS, type CustomItemStatsDraft } from './customItem'
import { CustomItemTraitsFields } from './CustomItemTraitsFields'

const EQUIP_TYPE_HINTS: Partial<Record<CustomEquipType, string>> = {
  'light-armor': 'AC = base + full DEX modifier.',
  'medium-armor': 'AC = base + DEX modifier, up to +2.',
  'heavy-armor': 'AC = base, no DEX bonus.',
  shield: 'Adds its bonus to your AC.',
}

export type CustomItemStatsFieldsProps = {
  /** Prefix for accessible names, e.g. "Custom item" or "Edit custom item". */
  labelPrefix: string
  reference: EquipmentReference
  value: CustomItemStatsDraft
  onChange: (next: CustomItemStatsDraft) => void
}

export function CustomItemStatsFields({
  labelPrefix,
  reference,
  value,
  onChange,
}: CustomItemStatsFieldsProps) {
  const { equipType } = value
  const defaultArmorClass = equipType ? DEFAULT_CUSTOM_ARMOR_CLASS[equipType] : undefined
  const hint = equipType ? EQUIP_TYPE_HINTS[equipType] : undefined

  return (
    <>
    <div className="inv-stats-row">
      <label className="inv-field is-wide">
        <span>Type</span>
        <select
          aria-label={`${labelPrefix} type`}
          value={equipType}
          onChange={(event) =>
            // AC means different things per type (base vs. bonus), so it does not carry over.
            onChange({
              ...value,
              equipType: event.target.value as CustomEquipType | '',
              armorClass: '',
            })
          }
        >
          <option value="">Other</option>
          {Object.entries(CUSTOM_EQUIP_TYPE_LABELS).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
        {hint && <span>{hint}</span>}
      </label>
      {defaultArmorClass !== undefined && (
        <label className="inv-field">
          <span>{equipType === 'shield' ? 'AC bonus' : 'Base AC'}</span>
          <input
            type="number"
            min={0}
            max={30}
            step={1}
            aria-label={`${labelPrefix} armor class`}
            placeholder={String(defaultArmorClass)}
            value={value.armorClass}
            onChange={(event) => onChange({ ...value, armorClass: event.target.value })}
          />
        </label>
      )}
      <label className="inv-field">
        <span>Damage</span>
        <input
          type="text"
          aria-label={`${labelPrefix} damage`}
          placeholder="1d8 slashing"
          value={value.damage}
          onChange={(event) => onChange({ ...value, damage: event.target.value })}
        />
      </label>
      <label className="inv-field">
        <span>Cost</span>
        <input
          type="text"
          aria-label={`${labelPrefix} cost`}
          placeholder="15 gp"
          value={value.cost}
          onChange={(event) => onChange({ ...value, cost: event.target.value })}
        />
      </label>
      <label className="inv-field">
        <span>Weight (lb)</span>
        <input
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          aria-label={`${labelPrefix} weight in pounds`}
          placeholder="3"
          value={value.weight}
          onChange={(event) => onChange({ ...value, weight: event.target.value })}
        />
      </label>
    </div>
    <CustomItemTraitsFields
      labelPrefix={labelPrefix}
      reference={reference}
      value={value}
      onChange={onChange}
    />
    </>
  )
}
