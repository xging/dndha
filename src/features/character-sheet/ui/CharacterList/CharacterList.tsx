import { useState } from 'react'
import { Button, Icon, RpgChoiceGroup, RpgFrame, RpgPageBackdrop } from '@/design-system'
import type { CharacterRecord } from '../../domain/character'
import { useI18n } from '../../i18n/useI18n'
import type { CharacterListProps } from './CharacterList.types'
import { CharacterListHeader } from './components/CharacterListHeader'
import { CharacterListState } from './components/CharacterListState'
import { CharacterRow } from './components/CharacterRow'
import { DeleteCharacterDialog } from './components/DeleteCharacterDialog'
import { CharacterTheme } from '../CharacterTheme'
import './CharacterList.css'

export type { CharacterListProps }

export const CharacterList = ({
  characters,
  error,
  operationError,
  storageError,
  onDismissOperationError,
  headerActions,
  onRetry,
  onHome,
  onDice,
  onCreate,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
}: CharacterListProps) => {
  const [pendingDelete, setPendingDelete] = useState<CharacterRecord | null>(null)
  const [hasScrolled, setHasScrolled] = useState(false)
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
    if (characters.length === 0) return <CharacterListState key="empty" status="empty" />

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
    <CharacterTheme>
    <RpgPageBackdrop className="character-list">
      <CharacterListHeader headerActions={headerActions} />
      <main className="character-list__content">
        <RpgChoiceGroup
          label={m.characters}
          selected="all"
          items={[
            { id: 'all', label: characters ? `${m.characterFilterAll} (${characters.length})` : m.characterFilterAll },
            { id: 'mine', label: m.characterFilterMine, icon: <Icon name="people" />, disabled: true, disabledReason: m.unavailable },
            { id: 'companions', label: m.characterFilterCompanions, icon: <Icon name="people" />, disabled: true, disabledReason: m.unavailable },
            { id: 'favorites', label: m.characterFilterFavorites, icon: <Icon name="star" />, disabled: true, disabledReason: m.unavailable },
          ]}
        />
        {onCreate && (
          <Button fullWidth height={44} onClick={onCreate} decorator="+" isAnimated>
            {m.newCharacter}
          </Button>
        )}
        <div className={`character-list__results-container${error === null && characters?.length ? ' character-list__results-container--has-characters' : ''}${hasScrolled ? ' character-list__results-container--scrolled' : ''}`}>
          <div
            className="character-list__results"
            role="region"
            aria-label={m.characters}
            tabIndex={0}
            onScroll={(event) => setHasScrolled(event.currentTarget.scrollTop > 0)}
          >
            {storageError && <div className="character-notice" role="alert"><p>{storageError}</p></div>}
            {operationError && (
              <div className="character-notice" role="alert">
                <p>{operationError}</p>
                <button type="button" className="character-button" onClick={onDismissOperationError}>{m.close}</button>
              </div>
            )}
            {renderContent()}
          </div>
        </div>
      </main>

      {pendingDelete && (
        <DeleteCharacterDialog
          character={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}

      <RpgFrame variant="navigation" className="character-bottom-nav">
        <RpgChoiceGroup
          variant="navigation"
          label={m.characters}
          selected="characters"
          onSelect={(id) => {
            if (id === 'home') onHome?.()
            if (id === 'dice') onDice?.()
          }}
          items={[
            { id: 'home', label: m.home, icon: <Icon name="home" />, disabled: !onHome, disabledReason: m.unavailable },
            { id: 'characters', label: m.characters, icon: <Icon name="characters" /> },
            { id: 'dice', label: m.dice, icon: <Icon name="dice" />, disabled: !onDice, disabledReason: m.unavailable },
            { id: 'reference', label: m.reference, icon: <Icon name="book" />, disabled: true, disabledReason: m.unavailable },
          ]}
        />
      </RpgFrame>
    </RpgPageBackdrop>
    </CharacterTheme>
  )
}
