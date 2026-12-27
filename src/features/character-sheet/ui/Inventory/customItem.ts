import type { ItemDefinition } from '../../compendium'
import type { CustomEquipType, InventoryItemRecord } from '../../domain/character'
import { DEFAULT_CUSTOM_ARMOR_CLASS } from '../../domain/equipment'
import type { RpgIconId } from './RpgIcons'

export const CUSTOM_EQUIP_TYPE_LABELS: Record<CustomEquipType, string> = {
  weapon: 'Weapon',
  'light-armor': 'Light armor',
  'medium-armor': 'Medium armor',
  'heavy-armor': 'Heavy armor',
  shield: 'Shield',
  accessory: 'Accessory',
}

export type CustomItemInput = {
  name: string
  iconId: RpgIconId
  description: string
  quantity: number
  damage: string
  cost: string
  /** Pounds per single item; null when the player left it blank. */
  weight: number | null
  equipType: CustomEquipType | null
  armorClass: number | null
}

/** Raw values of the optional stat inputs while the form is being edited. */
export type CustomItemStatsDraft = {
  damage: string
  cost: string
  weight: string
  equipType: CustomEquipType | ''
  armorClass: string
}

export const EMPTY_CUSTOM_ITEM_STATS: CustomItemStatsDraft = {
  damage: '',
  cost: '',
  weight: '',
  equipType: '',
  armorClass: '',
}

export function customItemStatsDraft(item: InventoryItemRecord): CustomItemStatsDraft {
  return {
    damage: item.customDamage ?? '',
    cost: item.customCost ?? '',
    weight: item.customWeight == null ? '' : String(item.customWeight),
    equipType: item.customEquipType ?? '',
    armorClass: item.customArmorClass == null ? '' : String(item.customArmorClass),
  }
}

function parseNonNegative(raw: string): number | null {
  if (raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : null
}

export function parseCustomItemStats(
  draft: CustomItemStatsDraft,
): Pick<CustomItemInput, 'damage' | 'cost' | 'weight' | 'equipType' | 'armorClass'> {
  const equipType = draft.equipType || null
  const defaultArmorClass = equipType ? DEFAULT_CUSTOM_ARMOR_CLASS[equipType] : undefined
  return {
    damage: draft.damage.trim(),
    cost: draft.cost.trim(),
    weight: parseNonNegative(draft.weight),
    equipType,
    // Types without a default (weapon, accessory) have no AC at all.
    armorClass:
      defaultArmorClass === undefined
        ? null
        : (parseNonNegative(draft.armorClass) ?? defaultArmorClass),
  }
}

/** Record fields shared by creating and editing a custom item. */
export function customItemRecordFields(input: CustomItemInput) {
  return {
    customName: input.name.trim(),
    customIconId: input.iconId,
    customDamage: input.damage.trim() || null,
    customCost: input.cost.trim() || null,
    customWeight: input.weight,
    customEquipType: input.equipType,
    customArmorClass: input.armorClass,
    description: input.description.trim() || null,
    quantity: Math.max(1, input.quantity),
  }
}

const STACK_KEYS = [
  'customName',
  'customIconId',
  'customDamage',
  'customCost',
  'customWeight',
  'customEquipType',
  'customArmorClass',
] as const

export function canStackItems(a: InventoryItemRecord, b: InventoryItemRecord): boolean {
  if (a.catalogItemId !== null || b.catalogItemId !== null) {
    return a.catalogItemId === b.catalogItemId
  }
  return STACK_KEYS.every((key) => (a[key] ?? null) === (b[key] ?? null))
}

/** Stats worth showing for an item, whether it comes from the catalog or is custom. */
export function itemStatDetails(
  item: InventoryItemRecord,
  catalogItem: ItemDefinition | null,
): { label: string; value: string }[] {
  const damage = item.customDamage ?? catalogItem?.damage
  const armorClass = item.customArmorClass ?? (catalogItem?.armorBase || undefined)
  const weight = item.customWeight ?? catalogItem?.weight
  const cost = item.customCost ?? catalogItem?.cost
  return [
    ...(damage ? [{ label: 'Damage', value: damage }] : []),
    ...(armorClass === undefined
      ? []
      : item.customEquipType === 'shield'
        ? [{ label: 'AC Bonus', value: `+${armorClass}` }]
        : [{ label: 'Base AC', value: String(armorClass) }]),
    ...(weight === undefined ? [] : [{ label: 'Weight', value: `${weight} lb` }]),
    ...(cost ? [{ label: 'Cost', value: cost }] : []),
  ]
}
