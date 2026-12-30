import type { CharacterRecord } from '../../../domain/character'
import { profileLabel } from '../../../domain/characterProfile'

export const describeCharacter = (character: CharacterRecord, levelLine: (level: number, rest: string) => string, freeLabel: string): string => {
  const identity = levelLine(character.level, [profileLabel(character, 'speciesId'), profileLabel(character, 'classId')].filter(Boolean).join(' '))
  return character.ruleset === 'free' ? `${freeLabel} · ${identity}` : identity
}
