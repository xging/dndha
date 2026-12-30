import type { AbilityId } from '../domain/character'
import type { SpellcastingProgression } from '../rules/engine'
import { compactAbility } from './abilities'
import { compactClasses, compactFeatures, compactSpellcastingRules, getClassProgression } from './compactLibrary'

export type ClassDefinition = {
  id: string
  name: string
  description: string
  hitDie: number
  primaryAbilities: AbilityId[]
  savingThrows: [AbilityId, AbilityId]
  skillChoices: { choose: number; from: string[] }
  armorProficiencies: string[]
  weaponProficiencies: string[]
  toolProficiencies?: string[]
  spellcasting: SpellcastingProgression
  spellcastingAbility?: AbilityId
  subclassIds: string[]
  features: { id: string; level: number; name: string; description: string }[]
  startingEquipmentSummary: string
}

const spellRules: Record<string, { ability: string }> = compactSpellcastingRules.classes

export const CLASSES: readonly ClassDefinition[] = compactClasses.map((cls) => {
  const key = cls.id.replace(/^class\./, '')
  const casting = spellRules[key]
  const multiclass = compactSpellcastingRules.multiclass_slot_contribution
  const firstLevel = getClassProgression(cls.id)?.levels[0]
  const pact = firstLevel && 'spellcastingProgression' in firstLevel &&
    'pactMagic' in firstLevel.spellcastingProgression
  const spellcasting: SpellcastingProgression = pact ? 'pact'
    : multiclass.full_caster_classes.includes(key) ? 'full'
      : multiclass.half_caster_classes.includes(key) ? 'half' : 'none'
  const saves = cls.savingThrowProficiencies.map(compactAbility)
  if (saves.length !== 2) throw new Error(`Expected two saving throws for ${cls.id}`)
  return {
    id: cls.id,
    name: cls.name.ru,
    description: '',
    hitDie: Number(cls.hitDie.slice(1)),
    primaryAbilities: cls.primaryAbilities.split(/_and_|_or_/).map(compactAbility),
    savingThrows: [saves[0], saves[1]],
    skillChoices: { choose: cls.proficiencies.skills.selection.choose, from: cls.proficiencies.skills.selection.fromRefs },
    armorProficiencies: cls.proficiencies.armor.map((armor) => armor === 'shields' ? 'Shields' : `${armor} armor`),
    weaponProficiencies: cls.proficiencies.weapons.map((weapon) =>
      typeof weapon === 'string' ? `${weapon} weapons` : `${weapon.type} (${('properties' in weapon ? weapon.properties : [weapon.property]).join(', ')})`),
    toolProficiencies: cls.proficiencies.tools.map((tool) => `${tool.type} (${tool.choose})`),
    spellcasting,
    ...(casting && { spellcastingAbility: compactAbility(casting.ability) }),
    subclassIds: cls.subclasses.map((subclass) => subclass.id),
    features: compactFeatures.filter((feature) => feature.classId === cls.id).map((feature) => ({
      id: feature.id, level: feature.level, name: feature.name.ru,
      description: typeof feature.description === 'string' ? feature.description : feature.description?.ru ?? '',
    })),
    startingEquipmentSummary: '',
  }
})

export const getClass = (id: string): ClassDefinition | undefined => {
  return CLASSES.find((cls) => cls.id === id)
}
