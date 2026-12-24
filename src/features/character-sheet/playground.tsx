import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { CharacterRecord } from './domain/character'
import { createCharacterRepository } from './services/characterRepository'
import { CharacterList } from './ui/CharacterList/CharacterList'

const repository = createCharacterRepository()

export function CharacterSheetPlayground() {
  const [characters, setCharacters] = useState<CharacterRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  return <CharacterList characters={characters} error={error} onRetry={load} />
}

createRoot(document.getElementById('root')!).render(<CharacterSheetPlayground />)
