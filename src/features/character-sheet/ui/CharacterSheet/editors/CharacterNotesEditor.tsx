import type { CharacterRecord } from '../../../domain/character'

type CharacterNotesEditorProps = {
  character: CharacterRecord
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

const NOTE_FIELDS = [
  ['backstory', 'Backstory'],
  ['personalityTraits', 'Personality Traits'],
  ['ideals', 'Ideals'],
  ['bonds', 'Bonds'],
  ['flaws', 'Flaws'],
  ['appearance', 'Appearance'],
  ['additionalNotes', 'Additional Notes'],
] as const

export const CharacterNotesEditor = ({ character, updateCharacter }: CharacterNotesEditorProps) => (
  <>
    {NOTE_FIELDS.map(([key, label]) => (
      <label key={key} className="sheet-detail-field">
        <span>{label}</span>
        <textarea
          rows={3}
          value={character.notes[key]}
          onChange={(event) => {
            const value = event.target.value
            updateCharacter((current) => ({
              ...current,
              notes: { ...current.notes, [key]: value },
            }))
          }}
        />
      </label>
    ))}
  </>
)
