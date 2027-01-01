import type { GameItemDefinition } from '../domain/gameContent'

/** Custom items the player can reuse on any character on this device. */
const KEY = 'universal-element-library'

type LibraryRead = { items: GameItemDefinition[]; ok: boolean }

const isLibraryItem = (item: unknown): item is GameItemDefinition => {
  if (!item || typeof item !== 'object') return false
  if (!('id' in item) || typeof item.id !== 'string' || !('name' in item) || typeof item.name !== 'string') return false
  return 'source' in item && !!item.source && typeof item.source === 'object'
    && 'kind' in item.source && item.source.kind === 'custom'
}

export const loadLibrary = (): LibraryRead => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(stored)) throw new Error('Expected an array of custom items')
    const items = stored.filter(isLibraryItem)
    if (items.length !== stored.length) {
      console.warn('Custom content contains invalid items; changes to the library are disabled.')
      return { items, ok: false }
    }
    return { items, ok: true }
  } catch (error) {
    console.warn('Unable to read custom content; changes to the library are disabled.', error)
    return { items: [], ok: false }
  }
}

export const listLibrary = (): GameItemDefinition[] => loadLibrary().items

/** Returns false when the device refuses the write; the character copy is unaffected. */
const write = (items: GameItemDefinition[]): boolean => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
    return true
  } catch (error) {
    console.warn('Unable to save custom content.', error)
    return false
  }
}

/** An older copy, e.g. one removed from a stale character, never replaces a newer item. */
export const saveToLibrary = (item: GameItemDefinition): boolean => {
  const { items, ok } = loadLibrary()
  if (!ok) return false
  const stored = items.find((entry) => entry.id === item.id)
  if ((stored?.updatedAt ?? 0) > (item.updatedAt ?? 0)) return true
  return write([...items.filter((entry) => entry.id !== item.id), item])
}

export const deleteFromLibrary = (id: string): boolean => {
  const { items, ok } = loadLibrary()
  return ok && write(items.filter((entry) => entry.id !== id))
}
