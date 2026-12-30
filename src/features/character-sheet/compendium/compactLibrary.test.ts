import { describe, expect, it } from 'vitest'
import classes from './dnd2024/classes.json'
import subclasses from './dnd2024/subclasses.json'
import spells from './dnd2024/spells.json'
import backgrounds from './dnd2024/backgrounds.json'
import feats from './dnd2024/feats.json'
import species from './dnd2024/species.json'
import skills from './dnd2024/skills.json'
import {
  getBackground, getClass, getClassProgression, getClassResourceReferenceMaximum, getFeat, getFeature, getResourceRules,
  getSkill, getSpecies, getSpell, getSpellList, getSubclass, resolveEntity,
} from './compactLibrary'

describe('compact library', () => {
  it('resolves every main catalog entity using its original ID', () => {
    for (const [entries, lookup] of [
      [classes, getClass], [subclasses, getSubclass], [spells, getSpell],
      [backgrounds, getBackground], [feats, getFeat], [species, getSpecies],
      [skills, getSkill],
    ] as const) {
      for (const entry of entries) expect(lookup(entry.id)?.id).toBe(entry.id)
    }
    expect(resolveEntity('unknown')).toBeUndefined()
    expect(getSpell('class.barbarian')).toBeUndefined()
  })

  it('resolves class progression, class features, subclass features and spell lists', () => {
    for (const cls of classes) {
      const progression = getClassProgression(cls.id)
      expect(progression?.classId).toBe(cls.id)
      expect(progression?.levels).toHaveLength(20)
      for (const level of progression?.levels ?? []) {
        for (const id of level.classFeatureRefs) expect(getFeature(id)?.id).toBe(id)
      }
      for (const ref of cls.subclasses) expect(getSubclass(ref.id)?.classId).toBe(cls.id)
      for (const id of cls.proficiencies.skills.selection.fromRefs) expect(getSkill(id)?.id).toBe(id)
      const spellList = getSpellList(cls.id)
      if (cls.spellListRef) {
        expect(spellList?.id).toBe(cls.spellListRef)
        for (const id of spellList?.spellIds ?? []) expect(getSpell(id)?.id).toBe(id)
      } else {
        expect(spellList).toBeUndefined()
      }
    }
    for (const subclass of subclasses) {
      for (const level of subclass.progression) {
        for (const feature of level.features) expect(getFeature(feature.id)?.id).toBe(feature.id)
      }
    }
    expect(getResourceRules('resource.warlock.pact_magic_slots')?.ownerClassId).toBe('class.warlock')
    expect(getResourceRules('missing')).toBeUndefined()
  })

  it('reads numeric resource references without evaluating formulas or assigning values', () => {
    expect(getClassResourceReferenceMaximum('class.fighter', null, 1, 'resource.fighter.second_wind')).toBe(2)
    expect(getClassResourceReferenceMaximum('class.fighter', null, 4, 'resource.fighter.second_wind')).toBe(3)
    expect(getClassResourceReferenceMaximum('class.fighter', null, 1, 'resource.fighter.action_surge')).toBeUndefined()
    expect(getClassResourceReferenceMaximum('class.fighter', null, 1, 'resource.bardic_inspiration')).toBeUndefined()
  })
})
