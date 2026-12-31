import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
import { useI18n } from '../../i18n/useI18n'
import type { CharacterListProps } from './CharacterList.types'
import { CharacterListHeader } from './components/CharacterListHeader'
import { CharacterListState } from './components/CharacterListState'
import { CharacterRow } from './components/CharacterRow'
import { DeleteCharacterDialog } from './components/DeleteCharacterDialog'
import './CharacterList.css'

export type { CharacterListProps }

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
  const [pendingDelete, setPendingDelete] = useState<CharacterRecord | null>(null)
  const [activeFilter, setActiveFilter] = useState<'all' | 'mine' | 'companions' | 'favorites'>('all')
  const { m } = useI18n()

  const confirmDelete = () => {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)
    onDelete?.(target)
  }

  // The keys stop React from reusing DOM nodes (and their focus) between states.
  const renderContent = () => {
    if (error !== null) return <CharacterListState key="error" status="error" error={error} onRetry={onRetry} />
    if (characters === null) return <CharacterListState key="loading" status="loading" />
    if (characters.length === 0) return <CharacterListState key="empty" status="empty" onCreate={onCreate} />

    return (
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
    )
  }

  return (
    <main className="character-list">
      <CharacterListHeader headerActions={headerActions} onCreate={onCreate} />

      <nav className="character-filters" aria-label={m.characters}>
        {([
          ['all', m.characterFilterAll],
          ['mine', m.characterFilterMine],
          ['companions', m.characterFilterCompanions],
          ['favorites', m.characterFilterFavorites],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`character-filter${activeFilter === id ? ' is-active' : ''}`}
            aria-pressed={activeFilter === id}
            onClick={() => setActiveFilter(id)}
          >
            {id === 'mine' && <span className="character-filter-icon" aria-hidden="true">♙</span>}
            {id === 'companions' && <span className="character-filter-icon" aria-hidden="true">♟</span>}
            {id === 'favorites' && <span className="character-filter-icon" aria-hidden="true">☆</span>}
            {label}
          </button>
        ))}
      </nav>

      {renderContent()}

      {pendingDelete && (
        <DeleteCharacterDialog
          character={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}

      <nav className="character-bottom-nav" aria-label={m.characters}>
        <button type="button" className="character-bottom-item">
          <span aria-hidden="true">⌂</span>
          <span>{m.home}</span>
        </button>
        <button type="button" className="character-bottom-item is-active" aria-current="page">
          <span aria-hidden="true">♞</span>
          <span>{m.characters}</span>
        </button>
        <button type="button" className="character-bottom-item">
          <span aria-hidden="true">▣</span>
          <span>{m.dice}</span>
        </button>
        <button type="button" className="character-bottom-item">
          <span aria-hidden="true">▤</span>
          <span>{m.reference}</span>
        </button>
      </nav>
    </main>
  )
}
