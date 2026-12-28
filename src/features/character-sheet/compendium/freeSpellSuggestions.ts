import { SPELLS } from './spells'

// Suggestions from the local catalog. The complete catalog stays available to every class.
const CLASS_SPELL_IDS: Record<string, readonly string[]> = {
  bard: ['light', 'mage-hand', 'minor-illusion', 'prestidigitation', 'cure-wounds', 'healing-word', 'thunderwave', 'hold-person', 'invisibility', 'polymorph', 'teleport'],
  cleric: ['light', 'guidance', 'sacred-flame', 'cure-wounds', 'healing-word', 'bless', 'hold-person'],
  druid: ['guidance', 'cure-wounds', 'healing-word', 'thunderwave', 'hold-person', 'polymorph', 'cone-of-cold'],
  paladin: ['cure-wounds', 'bless'],
  ranger: ['cure-wounds'],
  sorcerer: ['fire-bolt', 'light', 'mage-hand', 'ray-of-frost', 'minor-illusion', 'prestidigitation', 'magic-missile', 'shield', 'burning-hands', 'mage-armor', 'sleep', 'thunderwave', 'misty-step', 'scorching-ray', 'hold-person', 'invisibility', 'fireball', 'counterspell', 'haste', 'fly', 'lightning-bolt', 'polymorph', 'cone-of-cold', 'teleport'],
  warlock: ['mage-hand', 'eldritch-blast', 'minor-illusion', 'prestidigitation', 'misty-step', 'hold-person', 'invisibility', 'counterspell', 'fly'],
  wizard: ['fire-bolt', 'light', 'mage-hand', 'ray-of-frost', 'minor-illusion', 'prestidigitation', 'magic-missile', 'shield', 'burning-hands', 'mage-armor', 'sleep', 'thunderwave', 'misty-step', 'scorching-ray', 'hold-person', 'invisibility', 'fireball', 'counterspell', 'haste', 'fly', 'lightning-bolt', 'polymorph', 'cone-of-cold', 'teleport'],
}

export function freeSpellSuggestions(classId: string) {
  const ids = CLASS_SPELL_IDS[classId] ?? []
  return SPELLS.filter(({ id }) => ids.includes(id))
}
