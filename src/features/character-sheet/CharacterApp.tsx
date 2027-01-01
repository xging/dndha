import { useCallback, useEffect, useState } from 'react'
import type { CharacterRecord } from './domain/character'
import { useCampaignRules } from './hooks/useCampaignRules'
import { useI18n } from './i18n/useI18n'
import { createCharacterRepository } from './services/characterRepository'
import { CampaignRulesButton } from './ui/CampaignRulesPanel/CampaignRulesButton'
import { CharacterCreator } from './ui/CharacterCreator/CharacterCreator'
import { CharacterList } from './ui/CharacterList/CharacterList'
import { CharacterSheet } from './ui/CharacterSheet'

const repository = createCharacterRepository()

type ViewState =
  | { kind: 'list' }
  | { kind: 'create' }
  | { kind: 'sheet'; character: CharacterRecord; editProfile?: boolean }

export const CharacterApp = ({ onHome, onDice }: { onHome?: () => void; onDice?: () => void }) => {
  const campaign = useCampaignRules()
  const { m } = useI18n()
  const [characters, setCharacters] = useState<CharacterRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [operationError, setOperationError] = useState<string | null>(null)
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
    setOperationError(null)
    try {
      await repository.duplicate(character.id)
      load()
    } catch (issue) {
      console.error('Unable to duplicate character.', issue)
      setOperationError(m.duplicateFailed)
    }
  }

  const handleDelete = async (character: CharacterRecord) => {
    setOperationError(null)
    try {
      await repository.delete(character.id)
      load()
    } catch (issue) {
      console.error('Unable to delete character.', issue)
      setOperationError(m.deleteFailed)
    }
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

  if (view.kind === 'sheet') {
    return (
      <CharacterSheet
        key={view.character.id}
        character={view.character}
        editProfileOnOpen={view.editProfile}
        campaignRules={campaign.resolveById(view.character.campaignId)}
        repository={repository}
        onBack={() => {
          load()
          setView({ kind: 'list' })
        }}
        onSaved={() => load()}
      />
    )
  }

  return (
    <CharacterList
      characters={characters}
      error={error}
      operationError={operationError}
      storageError={campaign.storageError ? m.campaignStorageFailed : null}
      onDismissOperationError={() => setOperationError(null)}
      headerActions={
        <CampaignRulesButton
          packs={campaign.packs}
          activePackId={campaign.activePackId}
          customPackIds={campaign.customPackIds}
          readOnly={campaign.storageError}
          storageError={campaign.storageError ? m.campaignStorageFailed : null}
          onSelect={campaign.selectPack}
          onImport={campaign.importPack}
          onRemove={campaign.removePack}
        />
      }
      onRetry={load}
      onHome={onHome}
      onDice={onDice}
      onCreate={() => setView({ kind: 'create' })}
      onOpen={(character) => setView({ kind: 'sheet', character })}
      onEdit={(character) => setView({ kind: 'sheet', character, editProfile: true })}
      onDuplicate={(character) => void handleDuplicate(character)}
      onDelete={(character) => void handleDelete(character)}
    />
  )
}
