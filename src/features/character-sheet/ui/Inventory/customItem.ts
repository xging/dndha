import type { ItemDefinition } from '../../compendium'
import {
  ITEM_BONUS_KEYS,
  type CustomEquipType,
  type CustomItemTraits,
  type InventoryItemRecord,
  type ItemBonuses,
} from '../../domain/character'
import { DEFAULT_CUSTOM_ARMOR_CLASS } from '../../domain/items'
import { EMPTY_TRAITS_DRAFT, parseTraits, traitsDraft, type TraitsDraft } from './customTraits'
import type { RpgIconId } from './rpgIconModel'

export const CUSTOM_EQUIP_TYPE_LABELS: Record<CustomEquipType, string> = {
  weapon: 'Weapon',
  'light-armor': 'Light armor',
  'medium-armor': 'Medium armor',
  'heavy-armor': 'Heavy armor',
  shield: 'Shield',
  accessory: 'Wearable or accessory',
}

export const ITEM_BONUS_LABELS: Record<keyof ItemBonuses, string> = {
  ac: 'AC',
  initiative: 'Initiative',
  speed: 'Speed (ft)',
  savingThrows: 'Saving throws',
  spellAttack: 'Spell attack',
  spellSaveDc: 'Spell save DC',
  str: 'STR',
  dex: 'DEX',
  con: 'CON',
  int: 'INT',
  wis: 'WIS',
  cha: 'CHA',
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
  imageDataUrl: string | null
  traits: CustomItemTraits | null
}

/** Raw values of the optional stat inputs while the form is being edited. */
export type CustomItemStatsDraft = {
  damage: string
  cost: string
  weight: string
  equipType: CustomEquipType | ''
  armorClass: string
  imageDataUrl: string | null
  traits: TraitsDraft
}

export const EMPTY_CUSTOM_ITEM_STATS: CustomItemStatsDraft = {
  damage: '',
  cost: '',
  weight: '',
  equipType: '',
  armorClass: '',
  imageDataUrl: null,
  traits: EMPTY_TRAITS_DRAFT,
}

export const customItemStatsDraft = (item: InventoryItemRecord): CustomItemStatsDraft => {
  return {
    damage: item.customDamage ?? '',
    cost: item.customCost ?? '',
    weight: item.customWeight == null ? '' : String(item.customWeight),
    equipType: item.customEquipType ?? '',
    armorClass: item.customArmorClass == null ? '' : String(item.customArmorClass),
    imageDataUrl: item.customImageDataUrl ?? null,
    traits: traitsDraft(item.customTraits),
  }
}

const parseNonNegative = (raw: string): number | null => {
  if (raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : null
}

export const parseCustomItemStats = (
  draft: CustomItemStatsDraft,
): Pick<CustomItemInput, 'damage' | 'cost' | 'weight' | 'equipType' | 'armorClass' | 'imageDataUrl' | 'traits'> => {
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
    imageDataUrl: draft.imageDataUrl,
    traits: parseTraits(draft.traits, equipType),
  }
}

/** Record fields shared by creating and editing a custom item. */
export const customItemRecordFields = (input: CustomItemInput) => {
  return {
    customName: input.name.trim(),
    customIconId: input.iconId,
    customDamage: input.damage.trim() || null,
    customCost: input.cost.trim() || null,
    customWeight: input.weight,
    customEquipType: input.equipType,
    customArmorClass: input.armorClass,
    customImageDataUrl: input.imageDataUrl,
    customTraits: input.traits,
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
  'customImageDataUrl',
] as const

export const canStackItems = (a: InventoryItemRecord, b: InventoryItemRecord): boolean => {
  if (a.catalogItemId !== null || b.catalogItemId !== null) {
    return a.catalogItemId === b.catalogItemId
  }
  return (
    STACK_KEYS.every((key) => (a[key] ?? null) === (b[key] ?? null)) &&
    // parseTraits always writes keys in the same order, so the text form is comparable.
    JSON.stringify(a.customTraits ?? null) === JSON.stringify(b.customTraits ?? null)
  )
}

/** Stats worth showing for an item, whether it comes from the catalog or is custom. */
export const itemStatDetails = (
  item: InventoryItemRecord,
  catalogItem: ItemDefinition | null,
): { label: string; value: string }[] => {
  const damage = item.customDamage ?? catalogItem?.damage
  const armorClass = item.customArmorClass ?? (catalogItem?.armorBase || undefined)
  const weight = item.customWeight ?? catalogItem?.weight
  const cost = item.customCost ?? catalogItem?.cost
  const bonuses = item.customTraits?.bonuses ?? {}
  return [
    ...(damage ? [{ label: 'Damage', value: damage }] : []),
    ...(armorClass === undefined
      ? []
      : item.customEquipType === 'shield'
        ? [{ label: 'AC Bonus', value: `+${armorClass}` }]
        : [{ label: 'Base AC', value: String(armorClass) }]),
    ...(weight === undefined ? [] : [{ label: 'Weight', value: `${weight} lb` }]),
    ...(cost ? [{ label: 'Cost', value: cost }] : []),
    ...ITEM_BONUS_KEYS.filter(key => key !== 'initiative').flatMap((key) => {
      const value = bonuses[key]
      return value ? [{ label: ITEM_BONUS_LABELS[key], value: value > 0 ? `+${value}` : String(value) }] : []
    }),
  ]
}
