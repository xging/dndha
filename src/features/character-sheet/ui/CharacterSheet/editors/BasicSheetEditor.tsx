import type { ReactNode } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import type { ResolvedCampaignRules } from '../../../domain/campaignRules'
import { CharacterProfileForm } from '../../CharacterCreator/CharacterCreator'
import { ActiveEffectsEditor } from './ActiveEffectsEditor'
import { CharacterHpEditor } from './CharacterHpEditor'
import { CharacterNotesEditor } from './CharacterNotesEditor'
import { CharacterProgressEditor } from './CharacterProgressEditor'
import { SheetEditorFrame } from './SheetEditorFrame'
import type { SheetEditorSelection } from './SheetEditorSelection'

type BasicSheetEditorProps = {
  extraControls?: ReactNode
  selection: SheetEditorSelection
  character: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  flushSave: () => Promise<boolean>
  saveError: string | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export const BasicSheetEditor = ({
  extraControls,
  selection,
  character,
  campaignRules,
  flushSave,
  saveError,
  updateCharacter,
  onClose,
}: BasicSheetEditorProps) => {
  const shell = (
    title: string,
    controls: ReactNode,
    showSave = true,
  ) => (
    <SheetEditorFrame
      title={title}
      extraControls={extraControls}
      saveError={saveError}
      save={showSave ? flushSave : undefined}
      onClose={onClose}
    >
      {controls}
    </SheetEditorFrame>
  )

  if (selection.kind === 'profile') {
    return shell('Basic Information', (
      <div className="sheet-profile-form">
        <CharacterProfileForm
          existing={character}
          campaignRules={campaignRules}
          onSave={async (record) => {
            updateCharacter(() => record)
            if (await flushSave()) onClose()
            else throw new Error('Could not save character. Try again.')
          }}
          onCancel={onClose}
        />
      </div>
    ), false)
  }

  if (selection.kind === 'notes') {
    return shell('Character Details', (
      <CharacterNotesEditor character={character} updateCharacter={updateCharacter} />
    ))
  }

  if (selection.kind === 'effects') {
    return shell('Active effects', (
      <ActiveEffectsEditor character={character} updateCharacter={updateCharacter} />
    ))
  }

  if (selection.kind === 'hp') {
    return shell('Hit Points', (
      <CharacterHpEditor character={character} updateCharacter={updateCharacter} />
    ))
  }

  if (selection.kind === 'progress') {
    return shell('Level & Experience', (
      <CharacterProgressEditor
        character={character}
        campaignRules={campaignRules}
        updateCharacter={updateCharacter}
      />
    ))
  }

  return null
}
