import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../domain/character'
import { createCharacterRepository, IndexedDbCharacterRepository, InMemoryCharacterRepository } from './characterRepository'

const makeCharacter = (name = 'Aria') => {
  return createCharacterRecord({
    name,
    speciesId: 'elf',
    classId: 'wizard',
    backgroundId: 'sage',
    abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
    maxHp: 8,
  })
}

describe('InMemoryCharacterRepository', () => {
  it('saves, lists, gets and deletes characters', async () => {
    const repo = new InMemoryCharacterRepository()
    const first = makeCharacter('Aria')
    const second = makeCharacter('Borin')

    await repo.save(first)
    await repo.save(second)

    expect(await repo.get(first.id)).toMatchObject({ name: 'Aria' })
    expect((await repo.list()).map((record) => record.name).sort()).toEqual(['Aria', 'Borin'])

    await repo.delete(first.id)
    expect(await repo.get(first.id)).toBeNull()
    expect(await repo.list()).toHaveLength(1)
  })

  it('duplicates a character with a fresh ID and copy name', async () => {
    const repo = new InMemoryCharacterRepository()
    const original = await repo.save(makeCharacter('Aria'))

    const copy = await repo.duplicate(original.id)
    expect(copy).not.toBeNull()
    expect(copy?.id).not.toBe(original.id)
    expect(copy?.name).toBe('Aria (Copy)')

    const named = await repo.duplicate(original.id, 'Aria II')
    expect(named?.name).toBe('Aria II')
    expect(await repo.duplicate('missing-id')).toBeNull()
  })

  it('rejects invalid records instead of persisting them', async () => {
    const repo = new InMemoryCharacterRepository()
    const invalid = { ...makeCharacter(''), level: 25, currency: { cp: -1, sp: 0, ep: 0, gp: 0, pp: 0 } }

    await expect(repo.save(invalid)).rejects.toThrow(/Invalid character record/)
    expect(await repo.list()).toEqual([])
  })
})

describe('IndexedDbCharacterRepository', () => {
  it('does not silently use temporary storage when IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined)
    try {
      const repo = createCharacterRepository()
      await expect(repo.list()).rejects.toThrow('Persistent character storage is unavailable')
      await expect(repo.save(makeCharacter())).rejects.toThrow('Persistent character storage is unavailable')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('persists, restores, lists and deletes a character', async () => {
    const dbName = `dnd-character-sheet-test-${Date.now()}`
    const repo = new IndexedDbCharacterRepository(dbName)
    const character = makeCharacter('Persisted Aria')

    await repo.save(character)

    expect((await repo.get(character.id))?.name).toBe('Persisted Aria')
    expect((await repo.list()).map((record) => record.name)).toContain('Persisted Aria')

    await repo.delete(character.id)
    expect(await repo.get(character.id)).toBeNull()
  })
})
