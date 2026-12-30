import type { CharacterRecord } from '../../../domain/character'
import { useI18n } from '../../../i18n/useI18n'

type DeleteCharacterDialogProps = {
  character: CharacterRecord
  onCancel: () => void
  onConfirm: () => void
}

export const DeleteCharacterDialog = ({ character, onCancel, onConfirm }: DeleteCharacterDialogProps) => {
  const { m } = useI18n()

  return (
    <div className="character-dialog-backdrop" role="presentation">
      <div
        className="character-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-character-title"
      >
        <h2 id="delete-character-title">{m.deleteTitle(character.name)}</h2>
        <p>{m.deleteHint}</p>
        <div className="character-dialog-actions">
          <button
            type="button"
            className="character-action-btn"
            onClick={onCancel}
          >
            {m.cancel}
          </button>
          <button
            type="button"
            className="character-action-btn is-danger"
            onClick={onConfirm}
          >
            {m.deleteCharacter}
          </button>
        </div>
      </div>
    </div>
  )
}
