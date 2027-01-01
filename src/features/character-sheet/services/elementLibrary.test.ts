import { afterEach, describe, expect, it, vi } from 'vitest'
import { deleteFromLibrary, listLibrary, loadLibrary, saveToLibrary } from './elementLibrary'

const key = 'universal-element-library'
const item = {
  id: 'custom-spell',
  name: 'Moon Lantern',
  category: 'spell' as const,
  source: { kind: 'custom' as const, id: 'player', name: 'My content' },
}

afterEach(() => {
  localStorage.removeItem(key)
  vi.restoreAllMocks()
})

describe('elementLibrary', () => {
  it('refuses writes rather than overwriting unreadable stored content', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(key, '{broken')

    expect(loadLibrary()).toEqual({ items: [], ok: false })
    expect(saveToLibrary(item)).toBe(false)
    expect(deleteFromLibrary(item.id)).toBe(false)
    expect(localStorage.getItem(key)).toBe('{broken')
  })

  it('keeps readable items visible without discarding invalid entries on writes', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const stored = JSON.stringify([item, { id: 'unrecognised' }])
    localStorage.setItem(key, stored)

    expect(listLibrary()).toEqual([item])
    expect(saveToLibrary({ ...item, name: 'Updated' })).toBe(false)
    expect(deleteFromLibrary(item.id)).toBe(false)
    expect(localStorage.getItem(key)).toBe(stored)
  })

  it('reports read and write failures without claiming to have saved', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })
    expect(saveToLibrary(item)).toBe(false)
    getItem.mockRestore()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage full')
    })
    expect(saveToLibrary(item)).toBe(false)
  })
})
