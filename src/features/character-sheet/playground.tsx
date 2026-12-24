import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { getClass, getSpecies } from './compendium'
import type { CharacterRecord } from './domain/character'
import { createCharacterRepository } from './services/characterRepository'
import { CharacterCreator } from './ui/CharacterCreator/CharacterCreator'
import { CharacterList } from './ui/CharacterList/CharacterList'

const repository = createCharacterRepository()

type ViewState =
  | { kind: 'list' }
  | { kind: 'create' }
  | { kind: 'edit'; character: CharacterRecord }
  | { kind: 'sheet'; character: CharacterRecord }

export function CharacterSheetPlayground() {
  const [characters, setCharacters] = useState<CharacterRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<ViewState>({ kind: 'list' })

  const load = useCallback(() => {
    repository
      .list()
      .then((records) => {
        setCharacters(records)
        setError(null)
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Unknown storage error')
      })
  }, [])

  useEffect(load, [load])

  const handleSave = async (record: CharacterRecord) => {
    const saved = await repository.save(record)
    load()
    setView({ kind: 'sheet', character: saved })
  }

  const handleDuplicate = async (character: CharacterRecord) => {
    await repository.duplicate(character.id)
    load()
  }

  const handleDelete = async (character: CharacterRecord) => {
    await repository.delete(character.id)
    load()
  }

  if (view.kind === 'create') {
    return (
      <CharacterCreator
        onSave={handleSave}
        onCancel={() => setView({ kind: 'list' })}
      />
    )
  }

  if (view.kind === 'edit') {
    return (
      <CharacterCreator
        existing={view.character}
        onSave={handleSave}
        onCancel={() => setView({ kind: 'list' })}
      />
    )
  }

  if (view.kind === 'sheet') {
    const { character } = view
    const species = getSpecies(character.speciesId)?.name ?? character.speciesId
    const cls = getClass(character.classId)?.name ?? character.classId
    return (
      <main className="character-list">
        <header className="character-list-header">
          <h1 className="character-list-title">{character.name}</h1>
          <button
            type="button"
            className="character-action-btn"
            onClick={() => setView({ kind: 'list' })}
          >
            All Characters
          </button>
        </header>
        <div className="character-notice">
          <h2>
            Level {character.level} {species} {cls}
          </h2>
          <p>
            HP: {character.currentHp}/{character.maxHp} · Interactive Character Sheet arrives in
            Stage 4.
          </p>
        </div>
      </main>
    )
  }

  return (
    <CharacterList
      characters={characters}
      error={error}
      onRetry={load}
      onCreate={() => setView({ kind: 'create' })}
      onOpen={(character) => setView({ kind: 'sheet', character })}
      onEdit={(character) => setView({ kind: 'edit', character })}
      onDuplicate={(character) => void handleDuplicate(character)}
      onDelete={(character) => void handleDelete(character)}
    />
  )
}

createRoot(document.getElementById('root')!).render(<CharacterSheetPlayground />)
