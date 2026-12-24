export type SpeciesTrait = {
  name: string
  description: string
}

export type SpeciesDefinition = {
  id: string
  name: string
  size: 'Small' | 'Medium' | 'Large'
  speed: number
  languages: string[]
  traits: SpeciesTrait[]
}

export const SPECIES: readonly SpeciesDefinition[] = [
  {
    id: 'dragonborn',
    name: 'Dragonborn',
    size: 'Medium',
    speed: 30,
    languages: ['Common', 'Draconic'],
    traits: [
      { name: 'Draconic Ancestry', description: 'Choose a dragon type: damage type, breath weapon and damage resistance.' },
      { name: 'Breath Weapon', description: 'Exhale destructive energy. Proficiency Bonus times per Long Rest.' },
      { name: 'Damage Resistance', description: 'Resistance to your ancestry damage type.' },
      { name: 'Darkvision', description: 'See in dim light within 60 feet as if it were bright light.' },
    ],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    size: 'Medium',
    speed: 30,
    languages: ['Common', 'Dwarvish'],
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 120 feet as if it were bright light.' },
      { name: 'Dwarven Resilience', description: 'Advantage on saving throws against poison; resistance to poison damage.' },
      { name: 'Dwarven Toughness', description: 'Your Hit Point maximum increases by 1, and increases by 1 each time you gain a level.' },
      { name: 'Smith\u2019s Tools', description: 'Proficiency with smith\u2019s tools.' },
    ],
  },
  {
    id: 'elf',
    name: 'Elf',
    size: 'Medium',
    speed: 30,
    languages: ['Common', 'Elvish'],
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet as if it were bright light.' },
      { name: 'Fey Ancestry', description: 'Advantage on saving throws against being charmed; magic cannot put you to sleep.' },
      { name: 'Keen Senses', description: 'Proficiency in the Perception skill.' },
      { name: 'Trance', description: 'You do not need to sleep; you meditate for 4 hours instead.' },
    ],
  },
  {
    id: 'gnome',
    name: 'Gnome',
    size: 'Small',
    speed: 30,
    languages: ['Common', 'Gnomish'],
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet as if it were bright light.' },
      { name: 'Gnomish Cunning', description: 'Advantage on Intelligence, Wisdom and Charisma saving throws against magic.' },
    ],
  },
  {
    id: 'goliath',
    name: 'Goliath',
    size: 'Medium',
    speed: 35,
    languages: ['Common', 'Giant'],
    traits: [
      { name: 'Giant Ancestry', description: 'Choose Cloud Jaunt, Fire Burn, Frost Chill, Hill Topple, Stone Endurance or Storm Thunder. Each chosen benefit can be used a number of times equal to your Proficiency Bonus per Long Rest.' },
      { name: 'Large Form', description: 'From 5th level, you can use a Bonus Action to become Large for up to 10 minutes, and you regain this use after a Long Rest.' },
      { name: 'Powerful Build', description: 'You have Advantage on saving throws to end the Grappled condition and count as Large when determining carrying capacity.' },
    ],
  },
  {
    id: 'halfling',
    name: 'Halfling',
    size: 'Small',
    speed: 30,
    languages: ['Common', 'Halfling'],
    traits: [
      { name: 'Lucky', description: 'When you roll a 1 on a d20, you can reroll it and must use the new roll.' },
      { name: 'Brave', description: 'Advantage on saving throws against being frightened.' },
      { name: 'Halfling Nimbleness', description: 'You can move through the space of any creature that is of a size larger than you.' },
    ],
  },
  {
    id: 'human',
    name: 'Human',
    size: 'Medium',
    speed: 30,
    languages: ['Common'],
    traits: [
      { name: 'Extra Origin Feat', description: 'You gain an Origin feat of your choice.' },
      { name: 'Skillful', description: 'You gain proficiency in one skill of your choice.' },
      { name: 'Versatile', description: 'You gain proficiency with one of the following: skill, tool, or weapon of your choice.' },
    ],
  },
  {
    id: 'orc',
    name: 'Orc',
    size: 'Medium',
    speed: 30,
    languages: ['Common', 'Orcish'],
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 120 feet as if it were bright light.' },
      { name: 'Adrenaline Rush', description: 'Take a Bonus Action to Dash and gain Temporary Hit Points equal to your Proficiency Bonus. You can use this trait a number of times equal to your Proficiency Bonus per Long Rest.' },
      { name: 'Relentless Endurance', description: 'When reduced to 0 Hit Points but not killed outright, drop to 1 Hit Point instead (once per Long Rest).' },
      { name: 'Powerful Build', description: 'You count as one size larger when determining carrying capacity and related weight limits.' },
    ],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    size: 'Medium',
    speed: 30,
    languages: ['Common', 'Infernal'],
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet as if it were bright light.' },
      { name: 'Fiendish Resistance', description: 'Resistance to fire damage.' },
      { name: 'Infernal Legacy', description: 'You know the Thaumaturgy cantrip. At 3rd level you can cast Hellish Rebuke (as a 2nd-level spell) once per Long Rest; at 5th level, Darkness.' },
    ],
  },
]

export function getSpecies(id: string): SpeciesDefinition | undefined {
  return SPECIES.find((species) => species.id === id)
}
