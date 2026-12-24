export type FeatDefinition = {
  id: string
  name: string
  category: 'origin' | 'general'
  description: string
}

export const FEATS: readonly FeatDefinition[] = [
  { id: 'magic-initiate-cleric', name: 'Magic Initiate (Cleric)', category: 'origin', description: 'Learn two Cleric cantrips and one 1st-level Cleric spell (Guiding Bolt options by SRD text).' },
  { id: 'magic-initiate-druid', name: 'Magic Initiate (Druid)', category: 'origin', description: 'Learn two Druid cantrips and one 1st-level Druid spell.' },
  { id: 'magic-initiate-wizard', name: 'Magic Initiate (Wizard)', category: 'origin', description: 'Learn two Wizard cantrips and one 1st-level Wizard spell.' },
  { id: 'skilled', name: 'Skilled', category: 'origin', description: 'Gain proficiency in any combination of three skills or tools.' },
  { id: 'tough', name: 'Tough', category: 'origin', description: 'Your Hit Point maximum increases by 2, and increases by 2 each time you gain a level.' },
  { id: 'alert', name: 'Alert', category: 'origin', description: 'Gain a +5 bonus to Initiative and cannot be surprised while conscious.' },
  { id: 'lucky', name: 'Lucky', category: 'origin', description: 'Spend a luck point to reroll an attack roll, ability check, or saving throw.' },
  { id: 'musician', name: 'Musician', category: 'origin', description: 'Gain proficiency in three musical instruments; your Inspiring Song can grant Heroic Inspiration.' },
  { id: 'healer', name: 'Healer', category: 'origin', description: 'Stabilize a creature with a Healer\u2019s Kit and restore Hit Points when using it.' },
  { id: 'grappler', name: 'Grappler', category: 'origin', description: 'Improved grappling; advantage on attack rolls against a creature you are grappling.' },
  { id: 'tavern-brawler', name: 'Tavern Brawler', category: 'origin', description: 'Proficiency with improvised weapons and unarmed strikes; enhanced grapple after hitting.' },
  { id: 'shield-master', name: 'Shield Master', category: 'origin', description: 'Add your shield bonus to Dexterity saving throws; knock creatures prone with a shield bash.' },
  { id: 'savage-attacker', name: 'Savage Attacker', category: 'origin', description: 'Once per turn, reroll weapon damage dice and use the higher result.' },
  { id: 'crafter', name: 'Crafter', category: 'origin', description: 'Proficiency with three artisan\u2019s tools; craft mundane objects during a Long Rest.' },
  { id: 'keen-mind', name: 'Keen Mind', category: 'general', description: '+1 to Intelligence (max 20), perfect recall of anything seen or heard, always know direction and time.' },
]

export function getFeat(id: string): FeatDefinition | undefined {
  return FEATS.find((feat) => feat.id === id)
}
