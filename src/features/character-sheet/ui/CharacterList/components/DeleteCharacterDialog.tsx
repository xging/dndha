import { Modal } from '@/design-system'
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
    <Modal
      open
      role="alertdialog"
      title={m.deleteTitle(character.name)}
      description={m.deleteHint}
      closeLabel={m.cancel}
      onOpenChange={(open) => { if (!open) onCancel() }}
    >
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
    </Modal>
  )
}
