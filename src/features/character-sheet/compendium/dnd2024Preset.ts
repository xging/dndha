import type { CharacterRecord } from '../domain/character'
import type { GameItemDefinition, GameRulesPreset } from '../domain/gameContent'
import { getBackground } from './backgrounds'
import type { ClassDefinition } from './classes'
import { getFeat } from './feats'
import { freeSpellSuggestions } from './freeSpellSuggestions'
import { SKILLS } from './skills'
import type { SpeciesDefinition } from './species'
import { SPELLS } from './spells'
import { getSubclass } from './subclasses'

const source = { kind: 'preset', id: 'dnd-5e-2024', name: 'D&D 2024' } as const

const spells: GameItemDefinition[] = SPELLS.map((spell) => ({
  id: spell.id,
  name: spell.name,
  category: 'spell',
  source,
  type: spell.school,
  description: spell.description,
  properties: [
    { name: 'Level', value: String(spell.level) },
    { name: 'Casting time', value: spell.castingTime },
    { name: 'Range', value: spell.range },
    { name: 'Components', value: spell.components },
    { name: 'Duration', value: spell.duration },
    { name: 'Concentration', value: spell.concentration ? 'Yes' : 'No' },
    { name: 'Ritual', value: spell.ritual ? 'Yes' : 'No' },
    ...(spell.higherLevel ? [{ name: 'Higher level', value: spell.higherLevel }] : []),
  ],
}))

const skills: GameItemDefinition[] = SKILLS.map((skill) => ({
  id: skill.id,
  name: skill.name,
  category: 'skill',
  source,
  properties: [{ name: 'Ability', value: skill.ability.toUpperCase() }],
}))

export const DND_2024_PRESET: GameRulesPreset = {
  id: source.id,
  name: source.name,
  items: [...spells, ...skills],
  recoveryEvents: [
    { id: 'short-rest', name: 'Short Rest' },
    { id: 'long-rest', name: 'Long Rest' },
  ],
  restEvents: { short: 'short-rest', long: 'long-rest' },
}

/** Class, species, subclass and origin feat entries this character can take. */
export function dnd2024CharacterItems(
  character: CharacterRecord,
  characterClass?: ClassDefinition,
  species?: SpeciesDefinition,
): GameItemDefinition[] {
  const item = (
    id: string, type: string, category: 'feature' | 'trait', entry: { name: string; description: string },
  ): GameItemDefinition => ({ id, type, category, source, name: entry.name, description: entry.description })
  const subclass = character.subclassId ? getSubclass(character.subclassId) : undefined
  const background = getBackground(character.backgroundId)
  const feat = background ? getFeat(background.originFeatId) : undefined
  return [
    ...(characterClass?.features.map((feature, index) =>
      item(`class-${characterClass.id}-${index}`, 'class', 'feature', feature)) ?? []),
    ...(species?.traits.map((trait, index) =>
      item(`species-${species.id}-${index}`, 'species', 'trait', trait)) ?? []),
    ...(subclass ? [item(`subclass-${subclass.id}`, 'subclass', 'feature', subclass)] : []),
    ...(feat ? [item(`feat-${feat.id}`, 'feat', 'feature', feat)] : []),
  ]
}

export function dnd2024SuggestedSpellIds(classId: string): Set<string> {
  return new Set(freeSpellSuggestions(classId).map((spell) => spell.id))
}
