import { getSpellList } from './compactLibrary'
import { SPELLS } from './spells'

export const freeSpellSuggestions = (classId: string) => {
  const ids = new Set(getSpellList(classId)?.spellIds ?? [])
  return SPELLS.filter(({ id }) => ids.has(id))
}
