import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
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

      {renderContent()}

      {pendingDelete && (
        <DeleteCharacterDialog
          character={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </main>
  )
}
