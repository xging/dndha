import { useState, type ReactNode } from 'react'
import { getClass, getSpecies, getSubclass } from '../../compendium'
import type { CharacterRecord } from '../../domain/character'
import { freeProfileLabel } from '../../domain/freeCharacter'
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

function describeCharacter(character: CharacterRecord): string {
  if (character.ruleset === 'free') {
    const identity = [freeProfileLabel(character, 'speciesId'), freeProfileLabel(character, 'classId')].filter(Boolean)
    return ['Free', [`Level ${character.level}`, ...identity].join(' ')].join(' · ')
  }
  const species = getSpecies(character.speciesId)?.name ?? character.speciesId
  const className = getClass(character.classId)?.name ?? character.classId
  return `Level ${character.level} ${species} ${className}`
}

function CharacterRow({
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
}) {
  const subclass = character.subclassId ? getSubclass(character.subclassId)?.name : null
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  return (
    <li className="character-row">
      <button
        type="button"
        className="character-row-main"
        onClick={() => onOpen?.(character)}
        aria-label={`Open ${character.name}`}
      >
        <span className="character-portrait" aria-hidden="true">
          {character.portraitDataUrl
            ? <img src={character.portraitDataUrl} alt="" />
            : character.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="character-identity">
          <span className="character-name">{character.name}</span>
          <span className="character-summary">{describeCharacter(character)}</span>
          {subclass && <span className="character-summary">{subclass}</span>}
        </span>
        <span className="character-hp">
          <span className="character-hp-value">
            {character.currentHp}
            <span className="character-hp-max">/{character.maxHp} HP</span>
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
              Edit
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              className="character-action-btn"
              onClick={() => onDuplicate(character)}
            >
              Duplicate
            </button>
          )}
          {onRequestDelete && (
            <button
              type="button"
              className="character-action-btn is-danger"
              onClick={() => onRequestDelete(character)}
            >
              Delete
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export function CharacterList({
  characters,
  error,
  headerActions,
  onRetry,
  onCreate,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
}: CharacterListProps) {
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
        <h1 className="character-list-title">Characters</h1>
        <div className="character-list-header-actions">
          {headerActions}
          {onCreate && (
            <button type="button" className="character-button is-compact" onClick={onCreate}>
              New Character
            </button>
          )}
        </div>
      </header>

      {error !== null && (
        <div className="character-notice" role="alert">
          <h2>Characters could not be loaded</h2>
          <p>{error}</p>
          <button type="button" className="character-button" onClick={onRetry}>Try again</button>
        </div>
      )}

      {error === null && characters === null && (
        <p className="character-loading" role="status">Loading characters…</p>
      )}

      {error === null && characters?.length === 0 && (
        <div className="character-notice">
          <h2>No characters yet</h2>
          <p>Characters you create are saved on this device and appear here.</p>
          {onCreate && (
            <button type="button" className="character-button" onClick={onCreate}>
              Create Character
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
            <h2 id="delete-character-title">Delete {pendingDelete.name}?</h2>
            <p>This permanently removes the character from this device.</p>
            <div className="character-dialog-actions">
              <button
                type="button"
                className="character-action-btn"
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="character-action-btn is-danger"
                onClick={confirmDelete}
              >
                Delete character
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
