export type SubclassDefinition = {
  id: string
  classId: string
  name: string
  description: string
}

export const SUBCLASSES: readonly SubclassDefinition[] = [
  {
    id: 'berserker',
    classId: 'barbarian',
    name: 'Path of the Berserker',
    description: 'Relentless fury and fearless frenzy, trading reckless strikes for power.',
  },
  {
    id: 'college-of-lore',
    classId: 'bard',
    name: 'College of Lore',
    description: 'Knowledge in every field, Cutting Words, and magical secrets from other classes.',
  },
  {
    id: 'knowledge-domain',
    classId: 'cleric',
    name: 'Knowledge Domain',
    description: 'A divine seeker of knowledge, with enhanced skills and mind-reading channel divinity.',
  },
  {
    id: 'circle-of-the-land',
    classId: 'druid',
    name: 'Circle of the Land',
    description: 'Druids bound to a particular land, granting terrain spells and natural wardings.',
  },
  {
    id: 'champion',
    classId: 'fighter',
    name: 'Champion',
    description: 'A master of martial arts excellence: improved criticals and remarkable athleticism.',
  },
  {
    id: 'way-of-mercy',
    classId: 'monk',
    name: 'Way of Mercy',
    description: 'A healer who delivers merciful strikes or restorative touches with enchanted hands.',
  },
  {
    id: 'oath-of-devotion',
    classId: 'paladin',
    name: 'Oath of Devotion',
    description: 'Sacred oath to duty, honor and the greater good, sacred weapon and turning undead.',
  },
  {
    id: 'hunter',
    classId: 'ranger',
    name: 'Hunter',
    description: 'A versatile monster hunter with adaptive combat techniques against many foes.',
  },
  {
    id: 'thief',
    classId: 'rogue',
    name: 'Thief',
    description: 'A nimble-handed puzzle solver with fast hands, second-story climbing and use magic device.',
  },
  {
    id: 'draconic-bloodline',
    classId: 'sorcerer',
    name: 'Draconic Bloodline',
    description: 'Magic shaped by draconic ancestry: elemental affinity, dragon wings and draconic resilience.',
  },
  {
    id: 'fiend',
    classId: 'warlock',
    name: 'The Fiend',
    description: 'A pact with a fiend granting dark flames, temporary hit points and hellish resilience.',
  },
  {
    id: 'evoker',
    classId: 'wizard',
    name: 'School of Evocation',
    description: 'Mastery of damaging magic: sculpt spells, potent evocation and empowered cantrips.',
  },
]

export function getSubclass(id: string): SubclassDefinition | undefined {
  return SUBCLASSES.find((subclass) => subclass.id === id)
}

export function getSubclassesForClass(classId: string): SubclassDefinition[] {
  return SUBCLASSES.filter((subclass) => subclass.classId === classId)
}
