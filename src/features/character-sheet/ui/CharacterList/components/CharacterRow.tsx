import { characterPhoto, type CharacterRecord } from '../../../domain/character'
import { hasConfiguredHp, profileLabel } from '../../../domain/characterProfile'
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
  const { m } = useI18n()
  const subclass = profileLabel(character, 'subclassId')
  const photo = characterPhoto(character)
  const hpConfigured = hasConfiguredHp(character)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  return (
    <li className="character-row">
      <div className="character-card">
        <button
          type="button"
          className="character-favorite"
          aria-label={m.characterFilterFavorites}
        >
          ☆
        </button>
        <button
          type="button"
          className="character-row-main"
          onClick={() => onOpen?.(character)}
          aria-label={m.openCharacter(character.name)}
        >
        <span className="character-portrait" aria-hidden="true">
          {photo
            ? <img src={photo} alt="" />
            : character.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="character-identity">
          <span className="character-name">{character.name}</span>
          <span className="character-summary">{describeCharacter(character, m.levelLine, m.free)}</span>
          {subclass && <span className="character-summary">{subclass}</span>}
        </span>
        <span className="character-hp">
          <span className="character-hp-value">
            {hpConfigured ? character.currentHp : '—'}
            <span className="character-hp-max">{hpConfigured ? `/${character.maxHp} ${m.hp}` : ` ${m.hp}`}</span>
          </span>
          <span className="character-hp-track" aria-hidden="true">
            <span className="character-hp-fill" style={{ transform: `scaleX(${hpShare})` }} />
          </span>
        </span>
        <span className="character-open" aria-hidden="true">›</span>
        </button>

        {(onEdit || onDuplicate || onRequestDelete) && (
          <div className="character-row-actions">
            {onEdit && (
              <button
                type="button"
                className="character-action-btn"
                aria-label={m.edit}
                title={m.edit}
                onClick={() => onEdit(character)}
              >
                <span aria-hidden="true">✎</span>
              </button>
            )}
            {onDuplicate && (
              <button
                type="button"
                className="character-action-btn"
                aria-label={m.duplicate}
                title={m.duplicate}
                onClick={() => onDuplicate(character)}
              >
                <span aria-hidden="true">▣</span>
              </button>
            )}
            {onRequestDelete && (
              <button
                type="button"
                className="character-action-btn is-danger"
                aria-label={m.delete}
                title={m.delete}
                onClick={() => onRequestDelete(character)}
              >
                <span aria-hidden="true">⌫</span>
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  )
}
