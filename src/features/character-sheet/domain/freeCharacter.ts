import { getBackground, getClass, getSpecies } from '../compendium'
import type { CharacterRecord } from './character'

export const FREE_PROFILE_FIELDS = [
  ['speciesId', 'Species'],
  ['classId', 'Class'],
  ['backgroundId', 'Background'],
] as const

export type FreeProfileField = (typeof FREE_PROFILE_FIELDS)[number][0]

const profileLookup = { speciesId: getSpecies, classId: getClass, backgroundId: getBackground }

export function freeProfileLabel(character: CharacterRecord, field: FreeProfileField): string {
  return character.free?.customProfile[field] ||
    character.free?.profileLabels?.[field] ||
    profileLookup[field](character[field])?.name ||
    character[field]
}

export function parseFreeInteger(raw: string): number | null {
  const parsed = Number(raw)
  return raw.trim() && Number.isSafeInteger(parsed) ? parsed : null
}
