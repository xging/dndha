import { useEffect, useState } from 'react'
import type { SaveStatus } from '../../hooks/useCharacterSheet'

const SAVED_TOAST_MS = 1600

function SaveToast({ status }: { status: 'saving' | 'saved' }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (status !== 'saved') return
    const timer = setTimeout(() => setVisible(false), SAVED_TOAST_MS)
    return () => clearTimeout(timer)
  }, [status])

  if (!visible) return null
  return (
    <span className={`sheet-save-status is-${status}`} role="status">
      {status === 'saving' ? 'Saving…' : 'Saved'}
    </span>
  )
}

export function SheetSaveStatus({ status, error, onSave }: {
  status: SaveStatus
  error: string | null
  onSave: () => void
}) {
  if (status === 'pending' || status === 'error') {
    return (
      <div className="sheet-save-slot">
        <button type="button" className="sheet-btn" title={error ?? undefined} onClick={onSave}>
          {status === 'error' ? 'Retry save' : 'Save'}
        </button>
      </div>
    )
  }

  if (status === 'saving' || status === 'saved') {
    return <SaveToast key={status} status={status} />
  }

  return null
}
