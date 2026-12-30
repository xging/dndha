import { getSpellList } from './compactLibrary'
import { SPELLS } from './spells'

export function freeSpellSuggestions(classId: string) {
  const ids = new Set(getSpellList(classId)?.spellIds ?? [])
  return SPELLS.filter(({ id }) => ids.has(id))
}
