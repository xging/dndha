import type { CharacterSpellRecord } from '../domain/character'
import { itemSpellLevel } from '../domain/gameContent'

export type SpellDefinition = {
  id: string
  name: string
  level: number
  school: string
  castingTime: string
  range: string
  components: string
  duration: string
  concentration: boolean
  ritual: boolean
  description: string
  higherLevel?: string
}

export const SPELLS: readonly SpellDefinition[] = [
  { id: 'fire-bolt', name: 'Fire Bolt', level: 0, school: 'Evocation', castingTime: '1 action', range: '120 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Ranged spell attack dealing 1d10 fire damage. Damage increases at higher character levels.', higherLevel: 'Damage increases by 1d10 at 5th, 11th and 17th level.' },
  { id: 'light', name: 'Light', level: 0, school: 'Evocation', castingTime: '1 action', range: 'Touch', components: 'V, M (firefly or phosphorescent moss)', duration: '1 hour', concentration: false, ritual: false, description: 'An object shines with bright light in a 20-foot radius and dim light for an additional 20 feet.' },
  { id: 'mage-hand', name: 'Mage Hand', level: 0, school: 'Conjuration', castingTime: '1 action', range: '30 feet', components: 'V, S', duration: '1 minute', concentration: false, ritual: false, description: 'A spectral, floating hand manipulates objects, opens unlocked doors and containers, retrieves items.' },
  { id: 'guidance', name: 'Guidance', level: 0, school: 'Divination', castingTime: '1 action', range: 'Touch', components: 'V, S', duration: 'Concentration, up to 1 minute', concentration: true, ritual: false, description: 'Target adds 1d4 to one ability check of its choice before the spell ends.' },
  { id: 'sacred-flame', name: 'Sacred Flame', level: 0, school: 'Evocation', castingTime: '1 action', range: '60 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Flame-like radiance descends; Dexterity saving throw or 1d8 radiant damage.' },
  { id: 'eldritch-blast', name: 'Eldritch Blast', level: 0, school: 'Evocation', castingTime: '1 action', range: '120 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Beam of crackling energy deals 1d10 force damage on a hit. Multiple beams at higher levels.' },
  { id: 'ray-of-frost', name: 'Ray of Frost', level: 0, school: 'Evocation', castingTime: '1 action', range: '60 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Frigid beam deals 1d8 cold damage and reduces speed by 10 feet until the next turn.' },
  { id: 'minor-illusion', name: 'Minor Illusion', level: 0, school: 'Illusion', castingTime: '1 action', range: '30 feet', components: 'S, M (a bit of fleece)', duration: '1 minute', concentration: false, ritual: false, description: 'Create a sound or an image of an object within range.' },
  { id: 'prestidigitation', name: 'Prestidigitation', level: 0, school: 'Transmutation', castingTime: '1 action', range: '10 feet', components: 'V, S', duration: 'Up to 1 hour', concentration: false, ritual: false, description: 'Minor magical effects: harmless sensory effects, lit/extinguished small fires, cleans objects, minor illusions.' },
  { id: 'cure-wounds', name: 'Cure Wounds', level: 1, school: 'Abjuration', castingTime: '1 action', range: 'Touch', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Touch a creature and restore 1d8 + spellcasting modifier Hit Points.', higherLevel: 'Healing increases by 1d8 for each slot level above 1st.' },
  { id: 'healing-word', name: 'Healing Word', level: 1, school: 'Evocation', castingTime: '1 bonus action', range: '60 feet', components: 'V', duration: 'Instantaneous', concentration: false, ritual: false, description: 'A creature you can see regains 1d4 + spellcasting modifier Hit Points.', higherLevel: 'Healing increases by 1d4 for each slot level above 1st.' },
  { id: 'magic-missile', name: 'Magic Missile', level: 1, school: 'Evocation', castingTime: '1 action', range: '120 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Three glowing darts strike unerringly, each dealing 1d4 + 1 force damage.', higherLevel: 'One additional dart for each slot level above 1st.' },
  { id: 'shield', name: 'Shield', level: 1, school: 'Abjuration', castingTime: '1 reaction', range: 'Self', components: 'V, S', duration: '1 round', concentration: false, ritual: false, description: '+5 bonus to AC, including against the triggering attack, until the start of your next turn.' },
  { id: 'bless', name: 'Bless', level: 1, school: 'Enchantment', castingTime: '1 action', range: '30 feet', components: 'V, S, M (sprinkling of holy water or silver bar)', duration: 'Concentration, up to 1 minute', concentration: true, ritual: false, description: 'Up to three creatures add 1d4 to attack rolls and saving throws.' },
  { id: 'burning-hands', name: 'Burning Hands', level: 1, school: 'Evocation', castingTime: '1 action', range: 'Self (15-foot cone)', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Flames from your hands; Dexterity saving throw or 3d6 fire damage.', higherLevel: 'Damage increases by 1d6 for each slot level above 1st.' },
  { id: 'mage-armor', name: 'Mage Armor', level: 1, school: 'Abjuration', castingTime: '1 action', range: 'Touch', components: 'V, S, M (a piece of cured leather)', duration: '8 hours', concentration: false, ritual: false, description: 'Unarmored target\u2019s AC becomes 13 + Dexterity modifier while wearing no armor.' },
  { id: 'sleep', name: 'Sleep', level: 1, school: 'Enchantment', castingTime: '1 action', range: '90 feet', components: 'V, S, M (a pinch of fine sand)', duration: '1 minute', concentration: false, ritual: false, description: 'Creatures fall asleep until the spell ends or they take damage (5d8 Hit Points of creatures).' },
  { id: 'thunderwave', name: 'Thunderwave', level: 1, school: 'Evocation', castingTime: '1 action', range: 'Self (15-foot cube)', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Wave of thunderous force: Constitution saving throw or 2d8 thunder damage and pushed 10 feet.', higherLevel: 'Damage increases by 1d8 for each slot level above 1st.' },
  { id: 'misty-step', name: 'Misty Step', level: 2, school: 'Conjuration', castingTime: '1 bonus action', range: 'Self', components: 'V', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Briefly surrounded by mist, teleport up to 30 feet to an unoccupied space you can see.' },
  { id: 'scorching-ray', name: 'Scorching Ray', level: 2, school: 'Evocation', castingTime: '1 action', range: '120 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Three rays of fire; ranged spell attack, 2d6 fire damage on a hit.', higherLevel: 'One additional ray for each slot level above 2nd.' },
  { id: 'hold-person', name: 'Hold Person', level: 2, school: 'Enchantment', castingTime: '1 action', range: '60 feet', components: 'V, S, M (a small, straight piece of iron)', duration: 'Concentration, up to 1 minute', concentration: true, ritual: false, description: 'Paralyze a humanoid (Wisdom saving throw).', higherLevel: 'Target one additional creature for each slot level above 2nd.' },
  { id: 'invisibility', name: 'Invisibility', level: 2, school: 'Illusion', castingTime: '1 action', range: 'Touch', components: 'V, S, M (an eyelash encased in gum arabic)', duration: 'Concentration, up to 1 hour', concentration: true, ritual: false, description: 'Target becomes invisible until it attacks, casts a spell, or concentration ends.', higherLevel: 'Target one additional creature for each slot level above 2nd.' },
  { id: 'fireball', name: 'Fireball', level: 3, school: 'Evocation', castingTime: '1 action', range: '150 feet', components: 'V, S, M (a tiny ball of bat guano and sulfur)', duration: 'Instantaneous', concentration: false, ritual: false, description: '20-foot-radius explosion: Dexterity saving throw or 8d6 fire damage.', higherLevel: 'Damage increases by 1d6 for each slot level above 3rd.' },
  { id: 'counterspell', name: 'Counterspell', level: 3, school: 'Abjuration', castingTime: '1 reaction', range: '60 feet', components: 'S', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Interrupt a creature casting a spell of 3rd level or lower; higher levels require an ability check.' },
  { id: 'haste', name: 'Haste', level: 3, school: 'Transmutation', castingTime: '1 action', range: '30 feet', components: 'V, S, M (a shaving of licorice root)', duration: 'Concentration, up to 1 minute', concentration: true, ritual: false, description: 'Target gains double speed, +2 AC, advantage on Dexterity saving throws, and an extra action.' },
  { id: 'fly', name: 'Fly', level: 3, school: 'Transmutation', castingTime: '1 action', range: 'Touch', components: 'V, S, M (a wing feather from any bird)', duration: 'Concentration, up to 10 minutes', concentration: true, ritual: false, description: 'Target gains a flying speed of 60 feet.', higherLevel: 'Target one additional creature for each slot level above 3rd.' },
  { id: 'lightning-bolt', name: 'Lightning Bolt', level: 3, school: 'Evocation', castingTime: '1 action', range: 'Self (100-foot line)', components: 'V, S, M (a bit of glass or amber rod)', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Lightning streak: Dexterity saving throw or 8d6 lightning damage.', higherLevel: 'Damage increases by 1d6 for each slot level above 3rd.' },
  { id: 'polymorph', name: 'Polymorph', level: 4, school: 'Transmutation', castingTime: '1 action', range: '60 feet', components: 'V, S, M (a caterpillar cocoon)', duration: 'Concentration, up to 1 hour', concentration: true, ritual: false, description: 'Transform a creature into a beast of equal or lower Challenge Rating.' },
  { id: 'cone-of-cold', name: 'Cone of Cold', level: 5, school: 'Evocation', castingTime: '1 action', range: 'Self (60-foot cone)', components: 'V, S, M (a small crystal cone)', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Blast of cold air: Constitution saving throw or 8d8 cold damage.', higherLevel: 'Damage increases by 1d8 for each slot level above 5th.' },
  { id: 'teleport', name: 'Teleport', level: 7, school: 'Conjuration', castingTime: '1 action', range: '10 feet', components: 'V', duration: 'Instantaneous', concentration: false, ritual: false, description: 'Teleport yourself and up to eight willing creatures to a familiar destination.' },
]

export function getSpell(id: string): SpellDefinition | undefined {
  return SPELLS.find((spell) => spell.id === id)
}

export function getSpellsByLevel(level: number): SpellDefinition[] {
  return SPELLS.filter((spell) => spell.level === level)
}


export function groupCharacterSpells(records: CharacterSpellRecord[]) {
  const entries = records.flatMap((known) => {
    const catalog = known.custom || known.definition ? undefined : getSpell(known.spellId)
    const local = known.definition && {
      name: known.definition.name, description: known.definition.description ?? '',
      level: itemSpellLevel(known.definition),
    }
    const spell = local ?? known.custom ?? catalog
    return spell ? [{ known, spell, catalog }] : []
  })
  const levels = [...new Set(entries.map(({ spell }) => spell.level))]
    .sort((left, right) => (left ?? Infinity) - (right ?? Infinity))
  return levels.map((level) => ({
    level,
    spells: entries.filter(({ spell }) => spell.level === level),
  }))
}
