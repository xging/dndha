import type { GameItemDefinition } from '../domain/gameContent'

/** Custom items the player can reuse on any character on this device. */
const KEY = 'universal-element-library'

export const listLibrary = (): GameItemDefinition[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(stored)
      ? stored.filter((item): item is GameItemDefinition =>
        typeof item?.id === 'string' && typeof item.name === 'string' && item.source?.kind === 'custom')
      : []
  } catch {
    return []
  }
}

/** Returns false when the device refuses the write; the character copy is unaffected. */
const write = (items: GameItemDefinition[]): boolean => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

/** An older copy, e.g. one removed from a stale character, never replaces a newer item. */
export const saveToLibrary = (item: GameItemDefinition): boolean => {
  const items = listLibrary()
  const stored = items.find((entry) => entry.id === item.id)
  if ((stored?.updatedAt ?? 0) > (item.updatedAt ?? 0)) return true
  return write([...items.filter((entry) => entry.id !== item.id), item])
}

export const deleteFromLibrary = (id: string): boolean => {
  return write(listLibrary().filter((entry) => entry.id !== id))
}
