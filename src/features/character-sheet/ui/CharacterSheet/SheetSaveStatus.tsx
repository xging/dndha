import type { SaveStatus } from '../../hooks/useCharacterSheet'

export function SheetSaveStatus({ status, error, onSave }: {
  status: SaveStatus
  error: string | null
  onSave: () => void
}) {
  return (
    <div className="sheet-save-slot">
      {(status === 'pending' || status === 'error') && (
        <button type="button" className="sheet-btn" title={error ?? undefined} onClick={onSave}>
          {status === 'error' ? 'Retry save' : 'Save'}
        </button>
      )}
      {(status === 'saving' || status === 'saved') && (
        <span className={`sheet-save-status is-${status}`} role="status">
          {status === 'saving' ? 'Saving…' : 'Saved'}
        </span>
      )}
    </div>
  )
}
