import { describe, expect, it } from 'vitest'
import { DND_2024_PRESET } from '../compendium/dnd2024Preset'
import {
  catalogRecommendation,
  filterGameCatalog,
  type GameItemDefinition,
} from './gameContent'

describe('game catalog', () => {
  it('filters custom items without assuming D&D properties', () => {
    const items: GameItemDefinition[] = [
      { id: 'a', name: 'Sky Song', category: 'skill', source: { kind: 'custom', id: 'player', name: 'Player' }, type: 'Craft' },
      { id: 'b', name: 'Sky Step', category: 'ability', source: { kind: 'custom', id: 'player', name: 'Player' } },
    ]
    expect(filterGameCatalog(items, { search: ' SKY ', category: 'skill', type: 'Craft', sourceKind: 'custom' }))
      .toEqual([items[0]])
    expect(filterGameCatalog(items, { category: 'spell' })).toEqual([])
  })

  it('adapts compact D&D spells and skills with their original IDs', () => {
    const spell = filterGameCatalog(DND_2024_PRESET.items, { search: 'Огненный снаряд', category: 'spell' })[0]
    expect(spell).toMatchObject({
      id: 'spell.spell-156', source: { id: 'dnd-5e-2024' }, type: 'Воплощение',
      properties: expect.arrayContaining([{ name: 'Level', value: '0' }]),
    })
    expect(filterGameCatalog(DND_2024_PRESET.items, { search: 'Атлетика', category: 'skill' })[0])
      .toMatchObject({ id: 'skill.athletics', properties: [{ name: 'Ability', value: 'STR' }] })
  })

  it('combines class and race filters and recommends each matching criterion once', () => {
    const item: GameItemDefinition = {
      id: 'shared', name: 'Shared Gift', category: 'ability',
      source: { kind: 'custom', id: 'player', name: 'Player' },
      classIds: ['wizard'], speciesIds: ['elf'],
    }
    expect(filterGameCatalog([item], { classId: 'wizard', raceId: 'elf' })).toEqual([item])
    expect(filterGameCatalog([item], { classId: 'fighter', raceId: 'elf' })).toEqual([])
    expect(filterGameCatalog([item], { classId: 'wizard', raceId: 'human' })).toEqual([])

    const recommendation = catalogRecommendation(item, { classId: 'wizard', speciesId: 'elf' })
    expect(recommendation.recommended).toBe(true)
    expect(recommendation.reasons).toEqual(['class', 'race'])
  })

  it('updates recommendations at the optional character-level threshold without restricting the catalog', () => {
    const item: GameItemDefinition = {
      id: 'gift', name: 'Gift', category: 'ability',
      source: { kind: 'custom', id: 'player', name: 'Player' },
      classIds: ['wizard'], recommendedLevel: 3,
    }
    expect(catalogRecommendation(item, { classId: 'wizard', speciesId: '', level: 2 }).recommended).toBe(false)
    expect(catalogRecommendation(item, { classId: 'wizard', speciesId: '', level: 3 }).recommended).toBe(true)
    expect(filterGameCatalog([item], {})).toEqual([item])
  })

  it('uses the preset spell progression only for class recommendations, not catalog availability', () => {
    const fireball = DND_2024_PRESET.items.find((item) => item.id === 'spell.spell-157')!
    const character = { classId: 'class.wizard', speciesId: '', level: 2 }
    const recommend = (level: number) => catalogRecommendation(fireball, { ...character, level }, new Set(),
      DND_2024_PRESET.classRecommendationEligible!(fireball, { ...character, level })).recommended
    expect(recommend(2)).toBe(false)
    expect(recommend(5)).toBe(true)
    expect(recommend(25)).toBe(true)
    expect(filterGameCatalog([fireball], {})).toEqual([fireball])
    expect(catalogRecommendation({ ...fireball, speciesIds: ['elf'] },
      { ...character, speciesId: 'elf' }, new Set(), false).reasons).toEqual(['race'])
  })

  it('filters for explicit class associations without treating unbound items as class-specific', () => {
    const all: GameItemDefinition = {
      id: 'all', name: 'All Gift', category: 'spell',
      source: { kind: 'custom', id: 'player', name: 'Player' },
      classAssociation: 'all', speciesAssociation: 'all',
    }
    const unbound: GameItemDefinition = {
      id: 'none', name: 'Unbound Gift', category: 'feature',
      source: { kind: 'custom', id: 'player', name: 'Player' },
      classAssociation: 'none', speciesAssociation: 'none',
    }
    expect(filterGameCatalog([all, unbound], { classId: 'fighter', raceId: 'orc' }))
      .toEqual([all])
    expect(filterGameCatalog([all, unbound], {})).toEqual([all, unbound])
  })

  it('filters preset spell suggestions and class features by any selected class', () => {
    const cleric = filterGameCatalog(DND_2024_PRESET.items, { classId: 'class.cleric' })
    expect(cleric.map((item) => item.id)).toEqual(expect.arrayContaining(['spell.spell-009', 'feature.class.cleric.level-2.1']))
    expect(cleric.map((item) => item.id)).not.toContain('spell.spell-156')
    const wizardSpells = filterGameCatalog(DND_2024_PRESET.items, { classId: 'class.wizard', category: 'spell' })
    expect(wizardSpells.map((item) => item.id)).toContain('spell.spell-156')
    expect(wizardSpells.map((item) => item.id)).not.toContain('spell.spell-009')
  })

  it('filters race traits and class skill suggestions by their actual associations', () => {
    const elfTraits = filterGameCatalog(DND_2024_PRESET.items, { raceId: 'species.elf', category: 'trait' })
    expect(elfTraits.map((item) => item.id)).toContain('species.elf.3')
    expect(elfTraits.map((item) => item.id)).not.toContain('species.dwarf.2')
    expect(filterGameCatalog(DND_2024_PRESET.items, { classId: 'class.wizard', category: 'skill' })
      .map((item) => item.id)).toContain('skill.arcana')
    expect(filterGameCatalog(DND_2024_PRESET.items, { raceId: 'species.elf', category: 'spell' })).toEqual([])
  })

  it('combines a spell level including zero with class and source filters', () => {
    const cantrips = filterGameCatalog(DND_2024_PRESET.items, {
      classId: 'class.wizard', category: 'spell', sourceKind: 'preset', level: 0,
    })
    expect(cantrips.map((item) => item.id)).toContain('spell.spell-156')
    expect(cantrips.map((item) => item.id)).not.toContain('spell.spell-025')
    expect(filterGameCatalog(DND_2024_PRESET.items, { category: 'spell', level: 1 })
      .map((item) => item.id)).toContain('spell.spell-025')
  })
})
