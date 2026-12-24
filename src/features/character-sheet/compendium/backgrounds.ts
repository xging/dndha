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
    equipmentSummary: 'Holy symbol, prayer book, incense, vestments, common clothes, pouch with 15 gp',
  },
  {
    id: 'artisan',
    name: 'Artisan',
    description: 'You are a member of a guild of craftspeople, skilled in a particular field and closely associated with other artisans.',
    abilityScoreOptions: 'STR +2, DEX +1 or STR +1, DEX +1, INT +1',
    skillIds: ['investigation', 'persuasion'],
    originFeatId: 'crafter',
    toolProficiency: 'One kind of artisan\u2019s tools',
    equipmentSummary: 'Artisan\u2019s tools, letter of introduction, travel clothes, pouch with 25 gp',
  },
  {
    id: 'charlatan',
    name: 'Charlatan',
    description: 'You have always had a way with people, a knack for manipulating them, and capably play different roles.',
    abilityScoreOptions: 'DEX +2, CHA +1 or DEX +1, CHA +2',
    skillIds: ['deception', 'sleight-of-hand'],
    originFeatId: 'skilled',
    equipmentSummary: 'Fine clothes, disguise kit, tools of the trade, a con set-up, belt pouch with 15 gp',
  },
  {
    id: 'criminal',
    name: 'Criminal',
    description: 'You are an experienced criminal with a history of breaking the law, who has spent a lot of time among other criminal elements.',
    abilityScoreOptions: 'DEX +2, INT +1 or DEX +1, INT +1, WIS +1',
    skillIds: ['deception', 'stealth'],
    originFeatId: 'alert',
    toolProficiency: 'Thieves\u2019 tools',
    equipmentSummary: 'Crowbar, dark common clothes with hood, belt pouch with 15 gp',
  },
  {
    id: 'entertainer',
    name: 'Entertainer',
    description: 'You thrive in front of audiences, know how to entrance them, and can make your living from performance.',
    abilityScoreOptions: 'STR +2, CHA +1 or STR +1, CHA +2',
    skillIds: ['acrobatics', 'performance'],
    originFeatId: 'musician',
    toolProficiency: 'One kind of musical instrument',
    equipmentSummary: 'Musical instrument, belt pouch with 10 gp, costume',
  },
  {
    id: 'farmer',
    name: 'Farmer',
    description: 'You come from a rural background and share a life of labor and connection to the land.',
    abilityScoreOptions: 'CON +2, WIS +1 or CON +1, WIS +2',
    skillIds: ['animal-handling', 'nature'],
    originFeatId: 'tough',
    toolProficiency: 'Carpenter\u2019s tools',
    equipmentSummary: 'Sickle, artisan\u2019s tools, hempen rope, travel clothes, pouch with 10 gp',
  },
  {
    id: 'guard',
    name: 'Guard',
    description: 'You have an iron will, keen eyes, and experience as a watch member, bodyguard, or prison guard.',
    abilityScoreOptions: 'STR +2, INT +1 or STR +1, INT +1, WIS +1',
    skillIds: ['athletics', 'perception'],
    originFeatId: 'shield-master',
    equipmentSummary: 'Spear, light crossbow with 20 bolts, uniform, belt pouch with 10 gp',
  },
  {
    id: 'guide',
    name: 'Guide',
    description: 'You have a keen eye for terrain, spent time exploring the wilderness, and guided travelers through it.',
    abilityScoreOptions: 'DEX +2, WIS +1 or DEX +1, WIS +2',
    skillIds: ['nature', 'survival'],
    originFeatId: 'magic-initiate-druid',
    equipmentSummary: 'Bow, backpack, bedroll, mess kit, tinderbox, travel clothes, pouch with 10 gp',
  },
  {
    id: 'hermit',
    name: 'Hermit',
    description: 'You lived a life of seclusion, either in a sheltered community or alone, developing contemplative or personal power.',
    abilityScoreOptions: 'CON +2, WIS +1 or CON +1, WIS +2',
    skillIds: ['medicine', 'religion'],
    originFeatId: 'healer',
    toolProficiency: 'Herbalism kit',
    equipmentSummary: 'Scroll case with a spiritual text, winter blanket, clothes, herbalism kit, pouch with 5 gp',
  },
  {
    id: 'merchant',
    name: 'Merchant',
    description: 'You are a well-traveled and observant merchant, experienced with people and goods across many regions.',
    abilityScoreOptions: 'CHA +2, INT +1 or CHA +1, INT +2',
    skillIds: ['animal-handling', 'persuasion'],
    originFeatId: 'lucky',
    toolProficiency: 'Navigator\u2019s tools',
    equipmentSummary: 'Mule and cart, scales, fine clothes, pouch with 20 gp',
  },
  {
    id: 'noble',
    name: 'Noble',
    description: 'You understand wealth, power, and privilege, and carry a formal title or are deeply connected to nobility.',
    abilityScoreOptions: 'CHA +2, INT +1 or CHA +1, INT +2',
    skillIds: ['history', 'persuasion'],
    originFeatId: 'skilled',
    toolProficiency: 'One gaming set',
    equipmentSummary: 'Fine clothes, signet ring, scroll of pedigree, purse with 25 gp',
  },
  {
    id: 'sage',
    name: 'Sage',
    description: 'You spent years learning the lores of the multiverse, poring over tomes in libraries and universities.',
    abilityScoreOptions: 'INT +2, WIS +1 or INT +1, WIS +1, CHA +1',
    skillIds: ['arcana', 'history'],
    originFeatId: 'magic-initiate-wizard',
    equipmentSummary: 'Component pouch, quill and ink, small knife, clothes, belt pouch with 10 gp',
  },
  {
    id: 'sailor',
    name: 'Sailor',
    description: 'You sailed on a seagoing vessel for years, facing mighty storms, monster-filled seas, and pirates.',
    abilityScoreOptions: 'STR +2, DEX +1 or STR +1, DEX +2',
    skillIds: ['athletics', 'perception'],
    originFeatId: 'tavern-brawler',
    toolProficiency: 'Navigator\u2019s tools, vehicles (water)',
    equipmentSummary: 'Belaying pin (club), rope (50 feet), lucky charm, common clothes, pouch with 10 gp',
  },
  {
    id: 'soldier',
    name: 'Soldier',
    description: 'You are a warrior who trained for battle and served in an army, city watch, or company of mercenaries.',
    abilityScoreOptions: 'STR +2, CON +1 or STR +1, CON +2',
    skillIds: ['athletics', 'intimidation'],
    originFeatId: 'savage-attacker',
    toolProficiency: 'One kind of gaming set',
    equipmentSummary: 'Insignia of rank, trophy taken from a fallen enemy, deck of cards or dice set, common clothes, pouch with 10 gp',
  },
  {
    id: 'urchin',
    name: 'Urchin',
    description: 'You grew up in the streets of a city, orphaned and poor, learning to get by through guile and grit.',
    abilityScoreOptions: 'DEX +2, CHA +1 or DEX +1, CHA +2',
    skillIds: ['sleight-of-hand', 'stealth'],
    originFeatId: 'grappler',
    toolProficiency: 'Thieves\u2019 tools, disguise kit',
    equipmentSummary: 'Small knife, map of the city, pet mouse, token from your childhood, common clothes, pouch with 10 gp',
  },
  {
    id: 'wayfarer',
    name: 'Wayfarer',
    description: 'You are a traveler who has journeyed far and wide, seeing the world, its peoples, and its cultures.',
    abilityScoreOptions: 'WIS +2, DEX +1 or WIS +1, DEX +1, CHA +1',
    skillIds: ['insight', 'stealth'],
    originFeatId: 'lucky',
    toolProficiency: 'One kind of gaming set',
    equipmentSummary: 'Backpack, bedroll, mess kit, tinderbox, travel clothes, belt pouch with 16 gp',
  },
]

export function getBackground(id: string): BackgroundDefinition | undefined {
  return BACKGROUNDS.find((background) => background.id === id)
}
