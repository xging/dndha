import { describe, expect, it } from 'vitest'
import { BACKGROUNDS } from './backgrounds'
import { CLASSES } from './classes'
import { FEATS } from './feats'
import { ITEMS } from './items'
import { SKILLS } from './skills'
import { SPELLS } from './spells'
import { SPECIES } from './species'
import { SUBCLASSES } from './subclasses'

const expectUniqueIds = (items: readonly { id: string }[], label: string) => {
  const ids = items.map((item) => item.id)
  expect(new Set(ids).size, label).toBe(ids.length)
}

describe('compendium (SRD 5.2, D&D 5e 2024)', () => {
  it('has unique IDs in every collection', () => {
    expectUniqueIds(SKILLS, 'skills')
    expectUniqueIds(SPECIES, 'species')
    expectUniqueIds(BACKGROUNDS, 'backgrounds')
    expectUniqueIds(FEATS, 'feats')
    expectUniqueIds(CLASSES, 'classes')
    expectUniqueIds(SUBCLASSES, 'subclasses')
    expectUniqueIds(SPELLS, 'spells')
    expectUniqueIds(ITEMS, 'items')
  })

  it('references only known skills, feats and subclasses', () => {
    const skillIds = new Set(SKILLS.map((skill) => skill.id))
    const featIds = new Set(FEATS.map((feat) => feat.id))
    const subclassIds = new Set(SUBCLASSES.map((subclass) => subclass.id))

    for (const background of BACKGROUNDS) {
      for (const skillId of background.skillIds) expect(skillIds.has(skillId)).toBe(true)
      expect(featIds.has(background.originFeatId)).toBe(true)
      expect(background.abilityScoreOptions).toBeTruthy()
    }

    for (const cls of CLASSES) {
      for (const skillId of cls.skillChoices.from) expect(skillIds.has(skillId)).toBe(true)
      expect(cls.savingThrows).toHaveLength(2)
      expect(cls.hitDie).toBeGreaterThan(0)
      for (const subclassId of cls.subclassIds) expect(subclassIds.has(subclassId)).toBe(true)
    }

    for (const subclass of SUBCLASSES) {
      expect(CLASSES.some((cls) => cls.id === subclass.classId)).toBe(true)
    }
  })

  it('uses the compact library for character options', () => {
    expect(CLASSES).toHaveLength(12)
    expect(SPECIES).toHaveLength(10)
    expect(BACKGROUNDS).toHaveLength(16)
    expect(SPELLS).toHaveLength(321)
    expect(SPELLS.some((spell) => spell.id === 'spell.spell-001')).toBe(true)
    expect(ITEMS.some((item) => item.id === 'longsword')).toBe(true)
  })
})
