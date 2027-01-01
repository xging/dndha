import { RpgCharacterCard } from '@/design-system'
import { characterPhoto, type CharacterRecord } from '../../../domain/character'
import { hasConfiguredHp } from '../../../domain/characterProfile'
import { localizedProfileLabel } from '../../../i18n/profileLabels'
import { useI18n } from '../../../i18n/useI18n'
import type { CharacterListProps } from '../CharacterList.types'
import { describeCharacter } from '../utils/describeCharacter'

type CharacterRowProps = Pick<CharacterListProps, 'onOpen' | 'onEdit' | 'onDuplicate'> & {
  character: CharacterRecord
  onRequestDelete?: (character: CharacterRecord) => void
}

export const CharacterRow = ({
  character,
  onOpen,
  onEdit,
  onDuplicate,
  onRequestDelete,
}: CharacterRowProps) => {
  const { m, locale } = useI18n()
  const subclass = localizedProfileLabel(character, 'subclassId', locale)
  const photo = characterPhoto(character)
  const hpConfigured = hasConfiguredHp(character)
  return (
    <li className="character-row">
      <RpgCharacterCard
        name={character.name}
        summary={describeCharacter(character, locale)}
        subtitle={subclass}
        portrait={photo}
        classId={character.free?.customProfile?.classId ? null : character.classId}
        currentHp={hpConfigured ? character.currentHp : null}
        maxHp={hpConfigured ? character.maxHp : null}
        hpLabel={m.hp}
        temporaryHp={character.tempHp}
        temporaryHpLabel={m.temporaryHp}
        openLabel={m.openCharacter(character.name)}
        favoriteLabel={m.characterFilterFavorites}
        unavailableLabel={m.unavailable}
        editLabel={m.edit}
        duplicateLabel={m.duplicate}
        deleteLabel={m.delete}
        onOpen={onOpen ? () => onOpen(character) : undefined}
        onEdit={onEdit ? () => onEdit(character) : undefined}
        onDuplicate={onDuplicate ? () => onDuplicate(character) : undefined}
        onDelete={onRequestDelete ? () => onRequestDelete(character) : undefined}
      />
    </li>
  )
}
