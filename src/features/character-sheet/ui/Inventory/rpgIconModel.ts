import type { ItemDefinition } from '../../compendium'
import type { InventoryItemRecord } from '../../domain/character'

export type RpgIconId =
  | 'sword'
  | 'dagger'
  | 'axe'
  | 'bow'
  | 'staff'
  | 'armor-light'
  | 'armor-heavy'
  | 'shield'
  | 'potion-red'
  | 'potion-green'
  | 'rations'
  | 'kit'
  | 'ring'
  | 'bag-magic'
  | 'backpack'
  | 'torch'
  | 'rope'
  | 'tools'
  | 'scroll'
  | 'gem'
  | 'key'
  | 'misc'

export const RPG_ICON_OPTIONS: readonly { id: RpgIconId; label: string }[] = [
  { id: 'sword', label: 'Sword' },
  { id: 'dagger', label: 'Dagger' },
  { id: 'axe', label: 'Axe' },
  { id: 'bow', label: 'Bow' },
  { id: 'staff', label: 'Staff' },
  { id: 'armor-light', label: 'Light Armor' },
  { id: 'armor-heavy', label: 'Heavy Armor' },
  { id: 'shield', label: 'Shield' },
  { id: 'potion-red', label: 'Health Potion' },
  { id: 'potion-green', label: 'Elixir' },
  { id: 'rations', label: 'Rations' },
  { id: 'kit', label: 'Healer Kit' },
  { id: 'ring', label: 'Ring' },
  { id: 'bag-magic', label: 'Magic Bag' },
  { id: 'backpack', label: 'Backpack' },
  { id: 'torch', label: 'Torch' },
  { id: 'rope', label: 'Rope' },
  { id: 'tools', label: 'Tools' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'gem', label: 'Gem' },
  { id: 'key', label: 'Key' },
  { id: 'misc', label: 'Relic' },
]

export const isRpgIconId = (value: string | null | undefined): value is RpgIconId =>
  RPG_ICON_OPTIONS.some((option) => option.id === value)

export const resolveItemIconId = (
  item: InventoryItemRecord,
  catalogItem: ItemDefinition | null,
): RpgIconId => {
  if (isRpgIconId(item.customIconId)) {
    return item.customIconId
  }
  if (!catalogItem) return 'misc'

  const id = catalogItem.id
  if (id === 'dagger') return 'dagger'
  if (id === 'handaxe') return 'axe'
  if (id === 'shortbow' || id === 'longbow' || id === 'light-crossbow') return 'bow'
  if (id === 'quarterstaff') return 'staff'
  if (catalogItem.category === 'Weapons') return 'sword'

  if (id === 'shield' || catalogItem.type === 'Shield') return 'shield'
  if (catalogItem.category === 'Armor') {
    return catalogItem.type.toLowerCase().includes('heavy') ||
      catalogItem.type.toLowerCase().includes('medium')
      ? 'armor-heavy'
      : 'armor-light'
  }

  if (id === 'potion-of-healing' || id === 'potion-of-greater-healing') return 'potion-red'
  if (id === 'antitoxin') return 'potion-green'
  if (id === 'healers-kit') return 'kit'
  if (id === 'rations') return 'rations'
  if (id === 'bag-of-holding') return 'bag-magic'
  if (id === 'torch' || id === 'tinderbox') return 'torch'
  if (id === 'rope-50ft') return 'rope'
  if (id === 'backpack' || id === 'explorer-pack' || id === 'dungeoneers-pack' || id === 'bedroll' || id === 'waterskin') {
    return 'backpack'
  }
  if (catalogItem.category === 'Tools') return 'tools'
  if (catalogItem.category === 'Magic Items') return 'gem'
  if (catalogItem.category === 'Potions') return 'potion-red'
  if (catalogItem.category === 'Consumables') return 'rations'

  return 'misc'
}
