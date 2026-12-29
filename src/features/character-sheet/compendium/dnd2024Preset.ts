import type { CharacterRecord } from '../domain/character'
import { itemSpellLevel, type GameItemDefinition, type GameRulesPreset } from '../domain/gameContent'
import { pactSlotLevel, spellSlotsForLevel } from '../rules/engine'
import { getBackground } from './backgrounds'
import { CLASSES, type ClassDefinition } from './classes'
import { getFeat } from './feats'
import { freeSpellSuggestions } from './freeSpellSuggestions'
import { SKILLS } from './skills'
import { SPECIES, type SpeciesDefinition } from './species'
import { SPELLS } from './spells'
import { getSubclass } from './subclasses'

const source = { kind: 'preset', id: 'dnd-5e-2024', name: 'D&D 2024' } as const

// These are the catalog's existing suggestions, not rules restrictions.
const spellClasses = new Map<string, string[]>()
for (const cls of CLASSES) {
  for (const spell of freeSpellSuggestions(cls.id)) {
    const ids = spellClasses.get(spell.id) ?? []
    ids.push(cls.id)
    spellClasses.set(spell.id, ids)
  }
}

const spells: GameItemDefinition[] = SPELLS.map((spell) => ({
  id: spell.id,
  name: spell.name,
  category: 'spell',
  source,
  classIds: spellClasses.get(spell.id) ?? [],
  type: spell.school,
  description: spell.description,
  ...(spell.id === 'fire-bolt' && { scaling: [
    { level: 5, damage: '2d10 fire' }, { level: 11, damage: '3d10 fire' },
    { level: 17, damage: '4d10 fire' },
  ] }),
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

const classFeatures: GameItemDefinition[] = CLASSES.flatMap((cls) =>
  cls.features.map((feature, index) => ({
    id: `class-${cls.id}-${index}`,
    name: feature.name,
    category: 'feature' as const,
    source,
    type: 'class',
    classIds: [cls.id],
    description: feature.description,
  })))

const skills: GameItemDefinition[] = SKILLS.map((skill) => ({
  id: skill.id,
  name: skill.name,
  category: 'skill',
  source,
  classIds: CLASSES.filter((cls) => cls.skillChoices.from.includes(skill.id)).map((cls) => cls.id),
  properties: [{ name: 'Ability', value: skill.ability.toUpperCase() }],
}))

const speciesTraits: GameItemDefinition[] = SPECIES.flatMap((species) =>
  species.traits.map((trait, index) => ({
    id: `species-${species.id}-${index}`,
    name: trait.name,
    category: 'trait' as const,
    source,
    type: 'species',
    speciesIds: [species.id],
    description: trait.description,
  })))

export const DND_2024_PRESET: GameRulesPreset = {
  id: source.id,
  name: source.name,
  items: [...spells, ...skills, ...classFeatures, ...speciesTraits],
  recoveryEvents: [
    { id: 'short-rest', name: 'Short Rest' },
    { id: 'long-rest', name: 'Long Rest' },
  ],
  restEvents: { short: 'short-rest', long: 'long-rest' },
  classRecommendationEligible: (item, character) => {
    if (item.source.kind !== 'preset' || item.category !== 'spell') return true
    const level = itemSpellLevel(item)
    if (level === null || level === 0) return true
    const cls = CLASSES.find((entry) => entry.id === character.classId)
    if (!cls || cls.spellcasting === 'none') return true
    if (cls.spellcasting === 'pact') return level > 5 || level <= pactSlotLevel(character.level)
    return (spellSlotsForLevel(character.level, cls.spellcasting)[level - 1] ?? 0) > 0
  },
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
    ...(characterClass?.features.map((feature, index) => ({
      ...item(`class-${characterClass.id}-${index}`, 'class', 'feature', feature),
      classIds: [characterClass.id],
    })) ?? []),
    ...(species?.traits.map((trait, index) => ({
      ...item(`species-${species.id}-${index}`, 'species', 'trait', trait),
      speciesIds: [species.id],
    })) ?? []),
    ...(subclass ? [item(`subclass-${subclass.id}`, 'subclass', 'feature', subclass)] : []),
    ...(feat ? [item(`feat-${feat.id}`, 'feat', 'feature', feat)] : []),
  ]
}

export function dnd2024SuggestedSpellIds(classId: string): Set<string> {
  return new Set(freeSpellSuggestions(classId).map((spell) => spell.id))
}
