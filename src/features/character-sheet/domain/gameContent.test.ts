import { describe, expect, it } from 'vitest'
import { DND_2024_PRESET } from '../compendium/dnd2024Preset'
import { filterGameCatalog, type GameItemDefinition } from './gameContent'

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

  it('adapts existing D&D spells and skills without changing them', () => {
    const spell = filterGameCatalog(DND_2024_PRESET.items, { search: 'fire bolt', category: 'spell' })[0]
    expect(spell).toMatchObject({
      id: 'fire-bolt', source: { id: 'dnd-5e-2024' }, type: 'Evocation',
      properties: expect.arrayContaining([{ name: 'Level', value: '0' }]),
    })
    expect(filterGameCatalog(DND_2024_PRESET.items, { search: 'athletics', category: 'skill' })[0])
      .toMatchObject({ id: 'athletics', properties: [{ name: 'Ability', value: 'STR' }] })
  })
})
