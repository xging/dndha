import type { AbilityId } from '../domain/character'

export type ItemCategory =
  | 'Weapons'
  | 'Armor'
  | 'Potions'
  | 'Magic Items'
  | 'Adventuring Gear'
  | 'Tools'
  | 'Consumables'
  | 'Other'

export type ItemDefinition = {
  id: string
  name: string
  category: ItemCategory
  type: string
  /** Damage spec for weapons, e.g. "1d8 slashing". */
  damage?: string
  /** Flat AC for armor before Dexterity rules are applied; Shield = +2. */
  armorBase?: number
  maxDexBonus?: number | null
  twoHanded?: boolean
  metal?: boolean
  requiresAttunement?: boolean
  /** Scores needed to use the item without a penalty. */
  abilityRequirements?: Partial<Record<AbilityId, number>>
  cost: string
  weight: number
  description: string
}

export const ITEMS: readonly ItemDefinition[] = [
  { id: 'longsword', name: 'Longsword', category: 'Weapons', type: 'Martial melee', damage: '1d8 slashing', cost: '15 gp', weight: 3, description: 'Versatile (1d10 with two hands).' },
  { id: 'shortsword', name: 'Shortsword', category: 'Weapons', type: 'Martial melee', damage: '1d6 piercing', cost: '10 gp', weight: 2, description: 'Light weapon, well suited to two-weapon fighting.' },
  { id: 'rapier', name: 'Rapier', category: 'Weapons', type: 'Martial melee', damage: '1d8 piercing', cost: '25 gp', weight: 2, description: 'Finesse weapon: use Dexterity for attack and damage.' },
  { id: 'dagger', name: 'Dagger', category: 'Weapons', type: 'Simple melee/ranged', damage: '1d4 piercing', cost: '2 gp', weight: 1, description: 'Finesse, light, thrown (range 20/60).' },
  { id: 'quarterstaff', name: 'Quarterstaff', category: 'Weapons', type: 'Simple melee', damage: '1d6 bludgeoning', cost: '2 sp', weight: 4, description: 'Versatile (1d8 with two hands).' },
  { id: 'greatsword', twoHanded: true, abilityRequirements: { str: 13 }, name: 'Greatsword', category: 'Weapons', type: 'Martial melee', damage: '2d6 slashing', cost: '50 gp', weight: 6, description: 'Heavy, two-handed weapon.' },
  { id: 'handaxe', name: 'Handaxe', category: 'Weapons', type: 'Simple melee', damage: '1d6 slashing', cost: '5 gp', weight: 2, description: 'Versatile (1d8) and thrown (range 20/60).' },
  { id: 'shortbow', twoHanded: true, name: 'Shortbow', category: 'Weapons', type: 'Simple ranged', damage: '1d6 piercing', cost: '25 gp', weight: 2, description: 'Ammunition, range 80/320, two-handed.' },
  { id: 'longbow', twoHanded: true, abilityRequirements: { dex: 13 }, name: 'Longbow', category: 'Weapons', type: 'Martial ranged', damage: '1d8 piercing', cost: '50 gp', weight: 2, description: 'Ammunition, heavy, range 150/600, two-handed.' },
  { id: 'light-crossbow', twoHanded: true, name: 'Light Crossbow', category: 'Weapons', type: 'Simple ranged', damage: '1d8 piercing', cost: '25 gp', weight: 5, description: 'Ammunition, loading, range 80/320, two-handed.' },

  { id: 'padded-armor', name: 'Padded Armor', category: 'Armor', type: 'Light armor', armorBase: 11, maxDexBonus: null, cost: '5 gp', weight: 8, description: 'Light armor. AC = 11 + Dexterity modifier.' },
  { id: 'leather-armor', name: 'Leather Armor', category: 'Armor', type: 'Light armor', armorBase: 11, maxDexBonus: null, cost: '10 gp', weight: 10, description: 'Light armor. AC = 11 + Dexterity modifier.' },
  { id: 'studded-leather', name: 'Studded Leather', category: 'Armor', type: 'Light armor', armorBase: 12, maxDexBonus: null, cost: '45 gp', weight: 13, description: 'Light armor. AC = 12 + Dexterity modifier.' },
  { id: 'hide-armor', name: 'Hide Armor', category: 'Armor', type: 'Medium armor', armorBase: 12, maxDexBonus: 2, cost: '10 gp', weight: 12, description: 'Medium armor. AC = 12 + Dexterity modifier (max 2).' },
  { id: 'scale-mail', metal: true, name: 'Scale Mail', category: 'Armor', type: 'Medium armor', armorBase: 14, maxDexBonus: 2, cost: '50 gp', weight: 45, description: 'Medium armor. AC = 14 + Dexterity modifier (max 2). Disadvantage on Stealth.' },
  { id: 'breastplate', metal: true, name: 'Breastplate', category: 'Armor', type: 'Medium armor', armorBase: 14, maxDexBonus: 2, cost: '400 gp', weight: 20, description: 'Medium armor. AC = 14 + Dexterity modifier (max 2).' },
  { id: 'chain-mail', metal: true, abilityRequirements: { str: 13 }, name: 'Chain Mail', category: 'Armor', type: 'Heavy armor', armorBase: 16, maxDexBonus: 0, cost: '75 gp', weight: 55, description: 'Heavy armor. AC = 16. Requires Strength 13 to wear without penalties. Disadvantage on Stealth.' },
  { id: 'plate-armor', metal: true, abilityRequirements: { str: 15 }, name: 'Plate Armor', category: 'Armor', type: 'Heavy armor', armorBase: 18, maxDexBonus: 0, cost: '1500 gp', weight: 65, description: 'Heavy armor. AC = 18. Requires Strength 15. Disadvantage on Stealth.' },
  { id: 'shield', name: 'Shield', category: 'Armor', type: 'Shield', armorBase: 0, maxDexBonus: null, cost: '10 gp', weight: 6, description: '+2 bonus to AC while held. Requires proficiency.' },

  { id: 'potion-of-healing', name: 'Potion of Healing', category: 'Consumables', type: 'Potion', cost: '50 gp', weight: 0.5, description: 'Regain 2d4 + 2 Hit Points when drunk as an action.' },
  { id: 'potion-of-greater-healing', name: 'Potion of Greater Healing', category: 'Consumables', type: 'Potion', cost: '150 gp', weight: 0.5, description: 'Regain 4d4 + 4 Hit Points when drunk as an action.' },
  { id: 'antitoxin', name: 'Antitoxin', category: 'Consumables', type: 'Potion', cost: '50 gp', weight: 0.5, description: 'Advantage on saving throws against poison for 1 hour when drunk.' },
  { id: 'healers-kit', name: 'Healer\u2019s Kit', category: 'Consumables', type: 'Adventuring gear (consumable)', cost: '5 gp', weight: 3, description: '10 uses to stabilize a creature at 0 Hit Points.' },

  { id: 'explorer-pack', name: 'Explorer\u2019s Pack', category: 'Adventuring Gear', type: 'Pack', cost: '10 gp', weight: 8, description: 'Backpack, bedroll, mess kit, tinderbox, torches (10), rations (10 days), waterskin, rope (50 feet).' },
  { id: 'dungeoneers-pack', name: 'Dungeoneer\u2019s Pack', category: 'Adventuring Gear', type: 'Pack', cost: '12 gp', weight: 27.5, description: 'Backpack, crowbar, hammer, pitons (10), torches (10), tinderbox, rations (10 days), waterskin, rope (50 feet).' },
  { id: 'rope-50ft', name: 'Rope (50 feet)', category: 'Adventuring Gear', type: 'Adventuring gear', cost: '1 gp', weight: 10, description: 'Hempen rope, 50 feet long.' },
  { id: 'backpack', name: 'Backpack', category: 'Adventuring Gear', type: 'Container', cost: '2 gp', weight: 5, description: 'Holds 1 cubic foot / 30 lb of gear.' },
  { id: 'bedroll', name: 'Bedroll', category: 'Adventuring Gear', type: 'Adventuring gear', cost: '1 gp', weight: 7, description: 'For resting comfortably.' },
  { id: 'torch', name: 'Torch', category: 'Adventuring Gear', type: 'Adventuring gear', cost: '1 cp', weight: 1, description: 'Burns for 1 hour, shedding bright light in a 20-foot radius.' },
  { id: 'tinderbox', name: 'Tinderbox', category: 'Adventuring Gear', type: 'Adventuring gear', cost: '5 sp', weight: 1, description: 'Small container with flint, steel and tinder to light fires.' },

  { id: 'thieves-tools', name: 'Thieves\u2019 Tools', category: 'Tools', type: 'Tool', cost: '25 gp', weight: 1, description: 'Tools for picking locks and disarming traps.' },
  { id: 'disguise-kit', name: 'Disguise Kit', category: 'Tools', type: 'Tool', cost: '25 gp', weight: 3, description: 'Materials for creating disguises.' },
  { id: 'herbalism-kit', name: 'Herbalism Kit', category: 'Tools', type: 'Tool', cost: '5 gp', weight: 3, description: 'Tools for gathering and preparing herbs.' },

  { id: 'bag-of-holding', name: 'Bag of Holding', category: 'Magic Items', type: 'Wondrous item, uncommon', cost: '—', weight: 15, description: 'Interior space larger than its exterior: holds 500 lb, up to 64 cubic feet.' },

  { id: 'rations', name: 'Rations (1 day)', category: 'Consumables', type: 'Food', cost: '5 sp', weight: 2, description: 'Dry provisions for one day.' },
  { id: 'waterskin', name: 'Waterskin', category: 'Adventuring Gear', type: 'Container', cost: '2 sp', weight: 5, description: 'Holds 4 pints of water when full.' },
]

export const getItem = (id: string): ItemDefinition | undefined => {
  return ITEMS.find((item) => item.id === id)
}

export const getItemsByCategory = (category: ItemCategory): ItemDefinition[] => {
  return ITEMS.filter((item) => item.category === category)
}
