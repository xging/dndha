import type { CharacterRecord } from '../domain/character'
import { itemSpellLevel, type GameItemDefinition, type GameRulesPreset } from '../domain/gameContent'
import { getBackground } from './backgrounds'
import { CLASSES, type ClassDefinition } from './classes'
import { FEATS, getFeat } from './feats'
import { freeSpellSuggestions } from './freeSpellSuggestions'
import { getClassProgression, getSpell as getCompactSpell, getSubclass as getCompactSubclass } from './compactLibrary'
import { compactSpellcasting } from '../domain/compactProgression'
import { SKILLS } from './skills'
import { SPECIES, type SpeciesDefinition } from './species'
import { SPELLS } from './spells'

const source = { kind: 'preset', id: 'dnd-5e-2024', name: 'D&D 2024', reviewStatus: 'needs_source_review' } as const

// These are the catalog's existing suggestions, not rules restrictions.
const spellClasses = new Map<string, string[]>()
for (const cls of CLASSES) {
  for (const spell of freeSpellSuggestions(cls.id)) {
    const ids = spellClasses.get(spell.id) ?? []
    ids.push(cls.id)
    spellClasses.set(spell.id, ids)
  }
}

const spells: GameItemDefinition[] = SPELLS.map((spell) => {
  const definition = getCompactSpell(spell.id)
  if (!definition) throw new Error(`Unknown spell: ${spell.id}`)
  const mechanics = definition.mechanics
  return ({
  id: spell.id,
  name: spell.name,
  category: 'spell',
  source,
  classIds: spellClasses.get(spell.id) ?? [],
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
    ...(mechanics.damage.length ? [{ name: 'Damage', value: mechanics.damage.map((entry) => `${entry.formula} ${entry.type}`).join(', ') }] : []),
    ...(mechanics.healing_formulas.length ? [{ name: 'Healing', value: mechanics.healing_formulas.join(', ') }] : []),
    ...(mechanics.saving_throws.length ? [{ name: 'Saving throw', value: mechanics.saving_throws.join(', ') }] : []),
    ...(mechanics.conditions.length ? [{ name: 'Conditions', value: mechanics.conditions.join(', ') }] : []),
  ],
  })
})

const classFeatures: GameItemDefinition[] = CLASSES.flatMap((cls) =>
  cls.features.map((feature) => ({
    id: feature.id,
    name: feature.name,
    category: 'feature' as const,
    source,
    type: 'class',
    classIds: [cls.id],
    description: feature.description,
    recommendedLevel: feature.level,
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
    id: trait.id ?? `species-${species.id}-${index}`,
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
  items: [...spells, ...skills, ...classFeatures, ...speciesTraits, ...FEATS.map((feat) => ({
    id: feat.id, name: feat.name, category: 'feature' as const, type: 'feat', source, description: feat.description,
  }))],
  recoveryEvents: [
    { id: 'short-rest', name: 'Short Rest' },
    { id: 'long-rest', name: 'Long Rest' },
  ],
  restEvents: { short: 'short-rest', long: 'long-rest' },
  classRecommendationEligible: (item, character) => {
    if (item.source.kind !== 'preset' || item.category !== 'spell') return true
    const level = itemSpellLevel(item)
    if (level === null || level === 0) return true
    const levels = getClassProgression(character.classId)?.levels
    const maxLevel = levels?.[levels.length - 1]?.level ?? character.level
    const casting = compactSpellcasting(character.classId, Math.min(character.level, maxLevel))
    if (!casting) return false
    if (casting.pactSlotLevel) return level <= casting.pactSlotLevel
    return (casting.slots[level - 1] ?? 0) > 0
  },
}

/** Class, species, subclass and origin feat entries this character can take. */
export const dnd2024CharacterItems = (
  character: CharacterRecord,
  characterClass?: ClassDefinition,
  species?: SpeciesDefinition,
): GameItemDefinition[] => {
  const item = (
    id: string, type: string, category: 'feature' | 'trait', entry: { name: string; description: string },
  ): GameItemDefinition => ({ id, type, category, source, name: entry.name, description: entry.description })
  const subclass = character.subclassId ? getCompactSubclass(character.subclassId) : undefined
  const background = getBackground(character.backgroundId)
  const feat = background ? getFeat(background.originFeatId) : undefined
  return [
    ...(characterClass?.features.map((feature) => ({
      ...item(feature.id, 'class', 'feature', feature),
      classIds: [characterClass.id],
      recommendedLevel: feature.level,
    })) ?? []),
    ...(species?.traits.map((trait, index) => ({
      ...item(trait.id ?? `species-${species.id}-${index}`, 'species', 'trait', trait),
      speciesIds: [species.id],
    })) ?? []),
    ...(subclass && subclass.classId === character.classId ? subclass.progression.filter((entry) => entry.level <= character.level).flatMap((entry) =>
      entry.features.map((feature) => ({
        ...item(feature.id, 'subclass', 'feature', {
          name: feature.name.ru, description: feature.description,
        }),
        recommendedLevel: entry.level,
        classIds: [subclass.classId],
      }))) : []),
    ...(feat ? [item(feat.id, 'feat', 'feature', feat)] : []),
  ]
}

export const dnd2024SuggestedSpellIds = (classId: string): Set<string> => {
  return new Set(freeSpellSuggestions(classId).map((spell) => spell.id))
}
