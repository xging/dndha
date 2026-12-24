import type { AbilityId } from '../domain/character'
import type { SpellcastingProgression } from '../rules/engine'

export type ClassDefinition = {
  id: string
  name: string
  description: string
  hitDie: number
  primaryAbilities: AbilityId[]
  savingThrows: [AbilityId, AbilityId]
  skillChoices: { choose: number; from: string[] }
  armorProficiencies: string[]
  weaponProficiencies: string[]
  toolProficiencies?: string[]
  spellcasting: SpellcastingProgression
  spellcastingAbility?: AbilityId
  subclassIds: string[]
  features: { name: string; description: string }[]
  startingEquipmentSummary: string
}

export const CLASSES: readonly ClassDefinition[] = [
  {
    id: 'barbarian',
    name: 'Barbarian',
    description: 'A fierce warrior of primitive background who can enter a battle rage.',
    hitDie: 12,
    primaryAbilities: ['str'],
    savingThrows: ['str', 'con'],
    skillChoices: { choose: 2, from: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
    armorProficiencies: ['Light armor', 'Medium armor', 'Shields'],
    weaponProficiencies: ['Simple weapons', 'Martial weapons'],
    spellcasting: 'none',
    subclassIds: ['berserker'],
    features: [
      { name: 'Rage', description: 'Bonus damage while raging, with advantage on Strength checks and Strength saving throws.' },
      { name: 'Unarmored Defense', description: 'AC equals 10 + Dexterity modifier + Constitution modifier while wearing no armor.' },
    ],
    startingEquipmentSummary: 'Greataxe or any martial melee weapon, two handaxes, explorer\u2019s pack, four javelins',
  },
  {
    id: 'bard',
    name: 'Bard',
    description: 'An inspiring magician whose power echoes the music of creation.',
    hitDie: 8,
    primaryAbilities: ['cha'],
    savingThrows: ['dex', 'cha'],
    skillChoices: { choose: 3, from: ['acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleight-of-hand', 'stealth', 'survival'] },
    armorProficiencies: ['Light armor'],
    weaponProficiencies: ['Simple weapons', 'Hand crossbow', 'Longsword', 'Rapier', 'Shortsword'],
    toolProficiencies: ['Three musical instruments of your choice'],
    spellcasting: 'full',
    spellcastingAbility: 'cha',
    subclassIds: ['college-of-lore'],
    features: [
      { name: 'Bardic Inspiration', description: 'Grant an ally a die to add to one ability check, attack roll, or saving throw.' },
      { name: 'Jack of All Trades', description: 'Add half your Proficiency Bonus (rounded up) to ability checks that do not already include it.' },
    ],
    startingEquipmentSummary: 'Rapier, lute or other instrument, leather armor, dagger, entertainer\u2019s pack, 15 gp',
  },
  {
    id: 'cleric',
    name: 'Cleric',
    description: 'A priestly champion who casts spells drawn from divine magic.',
    hitDie: 8,
    primaryAbilities: ['wis'],
    savingThrows: ['wis', 'cha'],
    skillChoices: { choose: 2, from: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
    armorProficiencies: ['Light armor', 'Medium armor', 'Shields'],
    weaponProficiencies: ['Simple weapons'],
    spellcasting: 'full',
    spellcastingAbility: 'wis',
    subclassIds: ['knowledge-domain'],
    features: [
      { name: 'Divine Domain', description: 'Your subclass grants domain spells and additional features.' },
      { name: 'Channel Divinity', description: 'Divine energy used for effects granted by your domain.' },
    ],
    startingEquipmentSummary: 'Mace or warhammer, scale mail, light crossbow with bolts, priest\u2019s pack, shield, holy symbol, 5 gp',
  },
  {
    id: 'druid',
    name: 'Druid',
    description: 'A priest of the Old Faith, wielding the forces of nature and animals.',
    hitDie: 8,
    primaryAbilities: ['wis'],
    savingThrows: ['int', 'wis'],
    skillChoices: { choose: 2, from: ['animal-handling', 'arcana', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
    armorProficiencies: ['Light armor (nonmetal)', 'Medium armor (nonmetal)', 'Shields (nonmetal)'],
    weaponProficiencies: ['Club', 'Dagger', 'Dart', 'Javelin', 'Mace', 'Quarterstaff', 'Scimitar', 'Sling', 'Spear'],
    spellcasting: 'full',
    spellcastingAbility: 'wis',
    subclassIds: ['circle-of-the-land'],
    features: [
      { name: 'Druidic', description: 'You know Druidic, the secret language of druids.' },
      { name: 'Wild Shape', description: 'Assume the shape of a beast you have seen.' },
    ],
    startingEquipmentSummary: 'Wooden shield, scimitar, leather armor, explorer\u2019s pack, druidic focus, 20 gp',
  },
  {
    id: 'fighter',
    name: 'Fighter',
    description: 'A master of martial combat, skilled with a variety of weapons and armor.',
    hitDie: 10,
    primaryAbilities: ['str', 'dex'],
    savingThrows: ['str', 'con'],
    skillChoices: { choose: 2, from: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'] },
    armorProficiencies: ['All armor', 'Shields'],
    weaponProficiencies: ['Simple weapons', 'Martial weapons'],
    spellcasting: 'none',
    subclassIds: ['champion'],
    features: [
      { name: 'Fighting Style', description: 'Adopt a particular fighting style as your specialty.' },
      { name: 'Second Wind', description: 'Regain Hit Points once per Short or Long Rest.' },
    ],
    startingEquipmentSummary: 'Chain mail or leather armor, longbow with arrows, martial weapon and shield or two martial weapons, explorer\u2019s pack, 10 gp',
  },
  {
    id: 'monk',
    name: 'Monk',
    description: 'A master of martial arts, harnessing inner power to create magical effects.',
    hitDie: 8,
    primaryAbilities: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    skillChoices: { choose: 2, from: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
    armorProficiencies: [],
    weaponProficiencies: ['Simple weapons', 'Shortsword'],
    toolProficiencies: ['One tool type'],
    spellcasting: 'none',
    subclassIds: ['way-of-mercy'],
    features: [
      { name: 'Martial Arts', description: 'Unarmed strikes use Dexterity; damage die improves with monk level.' },
      { name: 'Unarmored Defense', description: 'AC equals 10 + Dexterity modifier + Wisdom modifier while wearing no armor and using no shield.' },
      { name: 'Ki', description: 'Fuel features such as Flurry of Blows, Patient Defense and Step of the Wind.' },
    ],
    startingEquipmentSummary: 'Shortsword or simple weapon, explorer\u2019s pack, 10 darts, 5 gp',
  },
  {
    id: 'paladin',
    name: 'Paladin',
    description: 'A holy warrior bound to a sacred oath, wielding divine magic.',
    hitDie: 10,
    primaryAbilities: ['str', 'cha'],
    savingThrows: ['wis', 'cha'],
    skillChoices: { choose: 2, from: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
    armorProficiencies: ['All armor', 'Shields'],
    weaponProficiencies: ['Simple weapons', 'Martial weapons'],
    spellcasting: 'half',
    spellcastingAbility: 'cha',
    subclassIds: ['oath-of-devotion'],
    features: [
      { name: 'Divine Sense', description: 'Detect good, evil, celestials, fiends and undead nearby.' },
      { name: 'Lay on Hands', description: 'Heal hit points or cure disease/poison with a pool of healing power.' },
      { name: 'Fighting Style', description: 'Adopt a particular fighting style.' },
      { name: 'Divine Smite', description: 'Spend a spell slot to deal extra radiant damage on a melee hit.' },
    ],
    startingEquipmentSummary: 'Martial weapon and shield or two martial weapons, five javelins, priest\u2019s pack, chain mail, holy symbol, 5 gp',
  },
  {
    id: 'ranger',
    name: 'Ranger',
    description: 'A warrior who uses martial prowess and wilderness skills to combat threats.',
    hitDie: 10,
    primaryAbilities: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    skillChoices: { choose: 3, from: ['animal-handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'] },
    armorProficiencies: ['Light armor', 'Medium armor', 'Shields'],
    weaponProficiencies: ['Simple weapons', 'Martial weapons'],
    spellcasting: 'half',
    spellcastingAbility: 'wis',
    subclassIds: ['hunter'],
    features: [
      { name: 'Favored Enemy', description: 'Advantage on tracking and recalling lore about chosen enemy types.' },
      { name: 'Fighting Style', description: 'Adopt a particular fighting style.' },
      { name: 'Natural Explorer', description: 'Adapted to a favored terrain; difficult terrain does not slow movement.' },
    ],
    startingEquipmentSummary: 'Scale mail or leather armor, two shortswords, dungeoneer\u2019s or explorer\u2019s pack, longbow with arrows, 10 gp',
  },
  {
    id: 'rogue',
    name: 'Rogue',
    description: 'A scoundrel who uses stealth and trickery to overcome obstacles and enemies.',
    hitDie: 8,
    primaryAbilities: ['dex'],
    savingThrows: ['dex', 'int'],
    skillChoices: { choose: 4, from: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight-of-hand', 'stealth'] },
    armorProficiencies: ['Light armor'],
    weaponProficiencies: ['Simple weapons', 'Hand crossbow', 'Longsword', 'Rapier', 'Shortsword'],
    toolProficiencies: ['Thieves\u2019 tools'],
    spellcasting: 'none',
    subclassIds: ['thief'],
    features: [
      { name: 'Sneak Attack', description: 'Once per turn, deal extra damage when attacking with advantage or with an ally nearby.' },
      { name: 'Thieves\u2019 Cant', description: 'Secret rogue language of thieves\u2019 guilds.' },
    ],
    startingEquipmentSummary: 'Rapier or shortsword, shortbow with arrows, burglar\u2019s pack, leather armor, two daggers, thieves\u2019 tools, 15 gp',
  },
  {
    id: 'sorcerer',
    name: 'Sorcerer',
    description: 'A spellcaster who draws on inherent magic in their blood.',
    hitDie: 6,
    primaryAbilities: ['cha'],
    savingThrows: ['con', 'cha'],
    skillChoices: { choose: 2, from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
    armorProficiencies: [],
    weaponProficiencies: ['Dagger', 'Dart', 'Sling', 'Quarterstaff', 'Light crossbow'],
    spellcasting: 'full',
    spellcastingAbility: 'cha',
    subclassIds: ['draconic-bloodline'],
    features: [
      { name: 'Sorcerous Origin', description: 'Inherent magic shaped by your origin, granting bonus spells and features.' },
      { name: 'Font of Magic', description: 'Sorcery Points fuel Metamagic and spell slot conversion.' },
    ],
    startingEquipmentSummary: 'Light crossbow with bolts or quarterstaff, component pouch or arcane focus, dungeoneer\u2019s pack, two daggers, 20 gp',
  },
  {
    id: 'warlock',
    name: 'Warlock',
    description: 'A wielder of magic derived from a bargain with an extraplanar entity.',
    hitDie: 8,
    primaryAbilities: ['cha'],
    savingThrows: ['wis', 'cha'],
    skillChoices: { choose: 2, from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
    armorProficiencies: ['Light armor'],
    weaponProficiencies: ['Simple weapons'],
    spellcasting: 'pact',
    spellcastingAbility: 'cha',
    subclassIds: ['fiend'],
    features: [
      { name: 'Otherworldly Patron', description: 'Your patron grants spells and features.' },
      { name: 'Pact Magic', description: 'Limited spell slots that recharge on a Short or Long Rest.' },
      { name: 'Eldritch Invocations', description: 'Fragile magical knowledge chosen as improvements.' },
    ],
    startingEquipmentSummary: 'Light crossbow with bolts or any simple weapon, component pouch or arcane focus, scholar\u2019s or dungeoneer\u2019s pack, leather armor, any simple weapon, two daggers, 15 gp',
  },
  {
    id: 'wizard',
    name: 'Wizard',
    description: 'A scholarly magic-user capable of manipulating reality through arcane study.',
    hitDie: 6,
    primaryAbilities: ['int'],
    savingThrows: ['int', 'wis'],
    skillChoices: { choose: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'] },
    armorProficiencies: [],
    weaponProficiencies: ['Dagger', 'Dart', 'Sling', 'Quarterstaff', 'Light crossbow'],
    spellcasting: 'full',
    spellcastingAbility: 'int',
    subclassIds: ['evoker'],
    features: [
      { name: 'Spellcasting', description: 'Prepare spells from your spellbook each day after a Long Rest.' },
      { name: 'Arcane Recovery', description: 'Regain expended spell slots once per Long Rest.' },
    ],
    startingEquipmentSummary: 'Quarterstaff or dagger, component pouch or arcane focus, scholar\u2019s pack, spellbook, 15 gp',
  },
]

export function getClass(id: string): ClassDefinition | undefined {
  return CLASSES.find((cls) => cls.id === id)
}
