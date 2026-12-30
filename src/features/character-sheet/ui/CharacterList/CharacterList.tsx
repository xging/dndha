import { useState, type ReactNode } from 'react'
import { characterPhoto, type CharacterRecord } from '../../domain/character'
import { hasConfiguredHp, profileLabel } from '../../domain/characterProfile'
import { useI18n } from '../../i18n/useI18n'
import { SettingsButton } from '../Settings/SettingsButton'
import './CharacterList.css'

export type CharacterListProps = {
  // null while the characters are loading.
  characters: CharacterRecord[] | null
  error: string | null
  // Extra controls shown before "New Character".
  headerActions?: ReactNode
  onRetry: () => void
  onCreate?: () => void
  onOpen?: (character: CharacterRecord) => void
  onEdit?: (character: CharacterRecord) => void
  onDuplicate?: (character: CharacterRecord) => void
  onDelete?: (character: CharacterRecord) => void
}

const describeCharacter = (character: CharacterRecord, levelLine: (level: number, rest: string) => string, freeLabel: string): string => {
  const identity = levelLine(character.level, [profileLabel(character, 'speciesId'), profileLabel(character, 'classId')].filter(Boolean).join(' '))
  return character.ruleset === 'free' ? `${freeLabel} · ${identity}` : identity
}

const CharacterRow = ({
  character,
  onOpen,
  onEdit,
  onDuplicate,
  onRequestDelete,
}: {
  character: CharacterRecord
  onOpen?: (character: CharacterRecord) => void
  onEdit?: (character: CharacterRecord) => void
  onDuplicate?: (character: CharacterRecord) => void
  onRequestDelete?: (character: CharacterRecord) => void
}) => {
  const { m } = useI18n()
  const subclass = profileLabel(character, 'subclassId')
  const photo = characterPhoto(character)
  const hpConfigured = hasConfiguredHp(character)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  return (
    <li className="character-row">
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
      </button>

      {(onEdit || onDuplicate || onRequestDelete) && (
        <div className="character-row-actions">
          {onEdit && (
            <button
              type="button"
              className="character-action-btn"
              onClick={() => onEdit(character)}
            >
              {m.edit}
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              className="character-action-btn"
              onClick={() => onDuplicate(character)}
            >
              {m.duplicate}
            </button>
          )}
          {onRequestDelete && (
            <button
              type="button"
              className="character-action-btn is-danger"
              onClick={() => onRequestDelete(character)}
            >
              {m.delete}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export const CharacterList = ({
  characters,
  error,
  headerActions,
  onRetry,
  onCreate,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
}: CharacterListProps) => {
  const { m } = useI18n()
  const [pendingDelete, setPendingDelete] = useState<CharacterRecord | null>(null)

  const confirmDelete = () => {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)
    onDelete?.(target)
  }

  return (
    <main className="character-list">
      <header className="character-list-header">
        <h1 className="character-list-title">{m.characters}</h1>
        <div className="character-list-header-actions">
          <SettingsButton />
          {headerActions}
          {onCreate && (
            <button type="button" className="character-button is-compact" onClick={onCreate}>
              {m.newCharacter}
            </button>
          )}
        </div>
      </header>

      {error !== null && (
        <div className="character-notice" role="alert">
          <h2>{m.loadFailed}</h2>
          <p>{error}</p>
          <button type="button" className="character-button" onClick={onRetry}>{m.tryAgain}</button>
        </div>
      )}

      {error === null && characters === null && (
        <p className="character-loading" role="status">{m.loading}</p>
      )}

      {error === null && characters?.length === 0 && (
        <div className="character-notice">
          <h2>{m.noCharacters}</h2>
          <p>{m.noCharactersHint}</p>
          {onCreate && (
            <button type="button" className="character-button" onClick={onCreate}>
              {m.createCharacter}
            </button>
          )}
        </div>
      )}

      {error === null && characters !== null && characters.length > 0 && (
        <ul className="character-rows">
          {characters.map((character) => (
            <CharacterRow
              key={character.id}
              character={character}
              onOpen={onOpen}
              onEdit={onEdit}
              onDuplicate={onDuplicate}
              onRequestDelete={onDelete ? setPendingDelete : undefined}
            />
          ))}
        </ul>
      )}

      {pendingDelete && (
        <div className="character-dialog-backdrop" role="presentation">
          <div
            className="character-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-character-title"
          >
            <h2 id="delete-character-title">{m.deleteTitle(pendingDelete.name)}</h2>
            <p>{m.deleteHint}</p>
            <div className="character-dialog-actions">
              <button
                type="button"
                className="character-action-btn"
                onClick={() => setPendingDelete(null)}
              >
                {m.cancel}
              </button>
              <button
                type="button"
                className="character-action-btn is-danger"
                onClick={confirmDelete}
              >
                {m.deleteCharacter}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
