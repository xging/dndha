import type { CharacterRecord } from './character'

/** Attunement is independent of equipment: an item keeps it while carried in the bag. */
export function attunedItemIds(record: CharacterRecord): string[] {
  return record.attunedItemInstanceIds ?? []
}

export function isAttuned(record: CharacterRecord, itemId: string): boolean {
  return attunedItemIds(record).includes(itemId)
}

/** Keeps the order of attunement, so only items past the limit count as exceeding it. */
export function setAttuned(
  record: CharacterRecord,
  itemId: string,
  attuned: boolean,
): CharacterRecord {
  const others = attunedItemIds(record).filter((id) => id !== itemId)
  return { ...record, attunedItemInstanceIds: attuned ? [...others, itemId] : others }
}
