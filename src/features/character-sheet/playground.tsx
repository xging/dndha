import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { CharacterRecord } from './domain/character'
import { useCampaignRules } from './hooks/useCampaignRules'
import { createCharacterRepository } from './services/characterRepository'
import { CampaignRulesButton } from './ui/CampaignRulesPanel/CampaignRulesButton'
import { CharacterCreator } from './ui/CharacterCreator/CharacterCreator'
import { CharacterList } from './ui/CharacterList/CharacterList'
import { CharacterSheet } from './ui/CharacterSheet/CharacterSheet'

const repository = createCharacterRepository()

type ViewState =
  | { kind: 'list' }
  | { kind: 'create' }
  | { kind: 'edit'; character: CharacterRecord }
  | { kind: 'sheet'; character: CharacterRecord }

export function CharacterSheetPlayground() {
  const campaign = useCampaignRules()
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
        campaignRules={campaign.resolvedActivePack}
        onSave={handleSave}
        onCancel={() => setView({ kind: 'list' })}
      />
    )
  }

  if (view.kind === 'edit') {
    return (
      <CharacterCreator
        existing={view.character}
        campaignRules={campaign.resolveById(view.character.campaignId)}
        onSave={handleSave}
        onCancel={() => setView({ kind: 'sheet', character: view.character })}
      />
    )
  }

  if (view.kind === 'sheet') {
    return (
      <CharacterSheet
        key={view.character.id}
        character={view.character}
        campaignRules={campaign.resolveById(view.character.campaignId)}
        repository={repository}
        initialViewMode="short"
        onBack={() => {
          load()
          setView({ kind: 'list' })
        }}
        onEdit={(character) => setView({ kind: 'edit', character })}
        onSaved={() => load()}
      />
    )
  }

  return (
    <CharacterList
      characters={characters}
      error={error}
      headerActions={
        <CampaignRulesButton
          packs={campaign.packs}
          activePackId={campaign.activePackId}
          customPackIds={campaign.customPackIds}
          onSelect={campaign.selectPack}
          onImport={campaign.importPack}
          onRemove={campaign.removePack}
        />
      }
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
