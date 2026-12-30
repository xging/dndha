import { describe, expect, it } from 'vitest'
import { DND_2024_PRESET } from '../compendium/dnd2024Preset'
import { createCharacterRecord } from './character'
import {
  addToCharacter, buildCatalog, elementStatus, markReady, removeFromCharacter,
  restoreAllUses, restoredNames, restoreElements, saveCustomElement, spendElement,
} from './characterElements'
import type { GameItemDefinition } from './gameContent'
import { validateCharacterRecord } from './validate'

const hero = () => createCharacterRecord({
  name: 'Vela', speciesId: 'species.elf', classId: 'class.wizard', backgroundId: 'background.sage', level: 3,
  abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 12, cha: 10 }, maxHp: 20,
})

const custom = (usage?: GameItemDefinition['usage']): GameItemDefinition => ({
  id: 'custom-1', name: 'Tide Call', category: 'ability',
  source: { kind: 'custom', id: 'player', name: 'My content' }, usage,
})

describe('character elements', () => {
  it('leaves an item without mechanics unrestricted', () => {
    let character = addToCharacter(hero(), custom())
    for (let use = 0; use < 3; use += 1) character = spendElement(character, 'custom-1')
    expect(character.elements?.[0]).toMatchObject({ used: 3 })
    expect(elementStatus(character, character.elements![0])).toEqual({ kind: 'ready' })
  })

  it('applies limit, resource cost and cooldown, then restores on the matching event only', () => {
    const resources = [{ id: 'm', name: 'Mana', current: 5, max: 5 }]
    let character = addToCharacter({ ...hero(), resources },
      custom({ limit: 2, cost: { resource: 'mana', amount: 3 }, cooldown: 'one round', restoreOn: ['long-rest'] }))

    character = spendElement(character, 'custom-1')
    expect(character.resources?.[0].current).toBe(2)
    expect(elementStatus(character, character.elements![0])).toEqual({ kind: 'cooldown' })
    expect(spendElement(character, 'custom-1')).toBe(character)

    character = markReady(character, 'custom-1')
    expect(elementStatus(character, character.elements![0])).toEqual({ kind: 'no-resource', resource: 'mana' })

    expect(restoreElements(character, ['short-rest']).elements?.[0].used).toBe(1)
    expect(restoreElements(character, ['long-rest']).elements?.[0]).toMatchObject({ used: 0, coolingDown: false })
  })

  it('shows legacy custom entries and converts one only when it is saved, keeping spent uses', () => {
    const legacy = {
      ...hero(),
      features: [{
        id: 'old', source: 'custom' as const, name: 'Old Gift', description: '',
        maxUses: 3, usesRemaining: 1, recharge: null,
      }],
    }
    const entry = buildCatalog(legacy, DND_2024_PRESET, [], [])
      .find(({ definition }) => definition.id === 'old')!
    expect(entry).toMatchObject({ onCharacter: true, definition: { category: 'ability', usage: { limit: 3 } } })
    expect(legacy.features).toHaveLength(1)

    const saved = saveCustomElement(legacy, { ...entry.definition, name: 'New Gift' })
    expect(saved.features).toEqual([])
    expect(saved.elements).toEqual([{ definition: expect.objectContaining({ name: 'New Gift' }), used: 2 }])
  })

  it('keeps preset content in the existing record fields and clears concentration on removal', () => {
    const bless = DND_2024_PRESET.items.find((item) => item.id === 'spell.spell-009')!
    const added = addToCharacter(hero(), bless)
    expect(added.spells).toContainEqual({ spellId: 'spell.spell-009', prepared: false })
    expect(added.elements).toBeUndefined()

    const removed = removeFromCharacter({ ...added, concentrationSpellId: 'spell.spell-009' }, bless)
    expect(removed.spells).not.toContainEqual(expect.objectContaining({ spellId: 'spell.spell-009' }))
    expect(removed.concentrationSpellId).toBeNull()
  })

  it('keeps class metadata for selected features without matching similarly named features of other classes', () => {
    const barbarianDefense = DND_2024_PRESET.items.find((item) => item.id === 'feature.class.barbarian.level-1.2')!
    const monkDefense = DND_2024_PRESET.items.find((item) => item.id === 'feature.class.monk.level-1.2')!
    const character = addToCharacter(hero(), barbarianDefense)
    const catalog = buildCatalog(character, DND_2024_PRESET, [], [])
    expect(catalog.find(({ definition }) => definition.id === barbarianDefense.id))
      .toMatchObject({ onCharacter: true, definition: { classIds: ['class.barbarian'] } })
    expect(catalog.find(({ definition }) => definition.id === monkDefense.id)?.onCharacter).toBe(false)
  })

  it('matches selected traits by ID rather than by a shared name', () => {
    const character = {
      ...hero(),
      features: [{
        id: 'species.dwarf.1', source: 'species' as const, name: 'Тёмное зрение', description: '',
        maxUses: null, usesRemaining: null, recharge: null,
      }],
    }
    const catalog = buildCatalog(character, DND_2024_PRESET, [], [])
    expect(catalog.find(({ definition }) => definition.id === 'species.elf.1')?.onCharacter).toBe(false)
    expect(catalog.find(({ definition }) => definition.id === 'species.dwarf.1')?.onCharacter).toBe(true)
  })

  it('keeps the selected copy independent from a newer library definition', () => {
    const character = spendElement(addToCharacter(hero(), { ...custom({ limit: 3 }), updatedAt: 2 }), 'custom-1')
    const libraryItem = { ...custom({ limit: 5 }), name: 'Ebb', category: 'spell' as const, updatedAt: 3 }
    const entries = buildCatalog(character, DND_2024_PRESET, [], [libraryItem])
      .filter(({ definition }) => definition.id === 'custom-1')
    expect(entries).toMatchObject([{ onCharacter: true, definition: { name: 'Tide Call', category: 'ability' } }])
    expect(character.elements?.[0].used).toBe(1)
  })

  it('stops offering ready-made content without removing what the character has', () => {
    const character = { ...addToCharacter(hero(), DND_2024_PRESET.items.find((item) => item.id === 'spell.spell-009')!), contentPreset: 'none' as const }
    const offered = buildCatalog(character, DND_2024_PRESET, [], [custom()])

    expect(offered.filter(({ definition }) => definition.source.kind === 'preset' && definition.category === 'spell')
      .map(({ definition }) => definition.id)).toEqual(['spell.spell-009'])
    expect(offered.map(({ definition }) => definition.id)).toContain('custom-1')
  })

  it('restores only spent uses on rest without game rules', () => {
    const base = {
      ...hero(), currentHp: 4, resources: [{ id: 'm', name: 'Mana', current: 1, max: 5 }],
      features: [{
        id: 'old', source: 'custom' as const, name: 'Old Gift', description: '',
        maxUses: 3, usesRemaining: 0, recharge: 'short' as const,
      }],
    }
    const character = spendElement(addToCharacter(base, custom({ limit: 1, restoreOn: ['short-rest'] })), 'custom-1')

    expect(restoredNames(character, ['short-rest'], DND_2024_PRESET)).toEqual(['Old Gift', 'Tide Call'])
    const rested = restoreAllUses(character, ['short-rest'], DND_2024_PRESET)
    expect(rested.features[0].usesRemaining).toBe(3)
    expect(rested.elements?.[0].used).toBe(0)
    expect(rested).toMatchObject({ currentHp: 4, resources: base.resources })
  })

  it('rejects records with broken element data', () => {
    const valid = addToCharacter(hero(), custom({ limit: 1 }))
    expect(validateCharacterRecord(valid)).not.toContain('invalid-element')
    expect(validateCharacterRecord({
      ...valid, elements: [{ definition: custom({ limit: -1 }), used: 0 }],
    })).toContain('invalid-element')
  })
})
