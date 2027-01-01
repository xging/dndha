import type { CharacterRecord } from '../../../domain/character'
import { messages, type Locale } from '../../../i18n/messages'
import { localizedProfileLabel } from '../../../i18n/profileLabels'

export const describeCharacter = (character: CharacterRecord, locale: Locale): string => {
  const m = messages[locale]
  const level = locale === 'ru' ? m.lvl(character.level) : m.levelLine(character.level, '')
  return [level, localizedProfileLabel(character, 'speciesId', locale), localizedProfileLabel(character, 'classId', locale)]
    .filter(Boolean).join(' · ')
}
