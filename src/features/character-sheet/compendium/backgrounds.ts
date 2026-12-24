export type BackgroundDefinition = {
  id: string
  name: string
  description: string
  /** Ability score increase options, e.g. "+2 / +1 or +1 / +1 / +1". */
  abilityScoreOptions: string
  skillIds: [string, string]
  originFeatId: string
  toolProficiency?: string
  equipmentSummary: string
}

export const BACKGROUNDS: readonly BackgroundDefinition[] = [
  {
    id: 'acolyte',
    name: 'Acolyte',
    description: 'You idolize a particular god or pantheon, act as an attendant to priests, and have learned sacred rites.',
    abilityScoreOptions: 'INT +2, WIS +1 or INT +1, WIS +1, CHA +1',
    skillIds: ['insight', 'religion'],
    originFeatId: 'magic-initiate-cleric',
    toolProficiency: 'Calligrapher\u2019s Supplies',
    equipmentSummary: 'Choose: Calligrapher\u2019s Supplies, prayer book, Holy Symbol, parchment (10), robe, 8 gp; or 50 gp',
  },
  {
    id: 'criminal',
    name: 'Criminal',
    description: 'You are an experienced criminal with a history of breaking the law, who has spent a lot of time among other criminal elements.',
    abilityScoreOptions: 'DEX +2, CON +1 or DEX +1, CON +1, INT +1',
    skillIds: ['sleight-of-hand', 'stealth'],
    originFeatId: 'alert',
    toolProficiency: 'Thieves\u2019 Tools',
    equipmentSummary: 'Choose: 2 daggers, Thieves\u2019 Tools, crowbar, 2 pouches, traveler\u2019s clothes, 16 gp; or 50 gp',
  },
  {
    id: 'sage',
    name: 'Sage',
    description: 'You spent years learning the lores of the multiverse, poring over tomes in libraries and universities.',
    abilityScoreOptions: 'CON +2, INT +1 or CON +1, INT +1, WIS +1',
    skillIds: ['arcana', 'history'],
    originFeatId: 'magic-initiate-wizard',
    toolProficiency: 'Calligrapher\u2019s Supplies',
    equipmentSummary: 'Choose: quarterstaff, Calligrapher\u2019s Supplies, history book, parchment (8), robe, 8 gp; or 50 gp',
  },
  {
    id: 'soldier',
    name: 'Soldier',
    description: 'You are a warrior who trained for battle and served in an army, city watch, or company of mercenaries.',
    abilityScoreOptions: 'STR +2, DEX +1 or STR +1, DEX +1, CON +1',
    skillIds: ['athletics', 'intimidation'],
    originFeatId: 'savage-attacker',
    toolProficiency: 'Choose one kind of Gaming Set',
    equipmentSummary: 'Choose: spear, shortbow, 20 arrows, gaming set, healer\u2019s kit, quiver, traveler\u2019s clothes, 14 gp; or 50 gp',
  },
]

export function getBackground(id: string): BackgroundDefinition | undefined {
  return BACKGROUNDS.find((background) => background.id === id)
}
