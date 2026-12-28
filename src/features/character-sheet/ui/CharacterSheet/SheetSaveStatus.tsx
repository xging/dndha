import type { SaveStatus } from '../../hooks/useCharacterSheet'

export function SheetSaveStatus({ status, error, onSave }: {
  status: SaveStatus
  error: string | null
  onSave: () => void
}) {
  if (status === 'idle') return null
  if (status === 'pending' || status === 'error') {
    return <button type="button" className="sheet-btn" title={error ?? undefined} onClick={onSave}>
      {status === 'error' ? 'Retry save' : 'Save'}
    </button>
  }
  return <span className={`sheet-save-status is-${status}`} role="status">{status === 'saving' ? 'Saving…' : 'Saved'}</span>
}
