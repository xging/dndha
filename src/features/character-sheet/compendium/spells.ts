import type { CharacterSpellRecord } from '../domain/character'
import { itemSpellLevel } from '../domain/gameContent'
import { compactSpells } from './compactLibrary'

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

export const SPELLS: readonly SpellDefinition[] = compactSpells.map((spell) => ({
  id: spell.id, name: spell.name.ru, level: spell.level, school: spell.school,
  castingTime: spell.casting_time, range: spell.range, components: spell.components,
  duration: spell.duration, concentration: spell.concentration, ritual: spell.ritual,
  description: spell.description, higherLevel: spell.mechanics.upcasting_summary || undefined,
}))

export const getSpell = (id: string): SpellDefinition | undefined => {
  return SPELLS.find((spell) => spell.id === id)
}

export const getSpellsByLevel = (level: number): SpellDefinition[] => {
  return SPELLS.filter((spell) => spell.level === level)
}

export const groupCharacterSpells = (records: CharacterSpellRecord[]) => {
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
  return levels.map((level) => ({ level, spells: entries.filter(({ spell }) => spell.level === level) }))
}
