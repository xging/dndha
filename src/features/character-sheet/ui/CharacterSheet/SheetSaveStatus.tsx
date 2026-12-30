import { useEffect, useState } from 'react'
import type { SaveStatus } from '../../hooks/useCharacterSheet'
import { useI18n } from '../../i18n/useI18n'

const SAVED_TOAST_MS = 1600

const SaveToast = ({ status }: { status: 'saving' | 'saved' }) => {
  const [visible, setVisible] = useState(true)
  const { m } = useI18n()

  useEffect(() => {
    if (status !== 'saved') return
    const timer = setTimeout(() => setVisible(false), SAVED_TOAST_MS)
    return () => clearTimeout(timer)
  }, [status])

  if (!visible) return null
  return (
    <span className={`sheet-save-status is-${status}`} role="status">
      {status === 'saving' ? m.saving : m.saved}
    </span>
  )
}

export const SheetSaveStatus = ({ status, error, onSave }: {
  status: SaveStatus
  error: string | null
  onSave: () => void
}) => {
  const { m } = useI18n()
  if (status === 'pending' || status === 'error') {
    return (
      <div className="sheet-save-slot">
        <button type="button" className="sheet-btn" title={error ?? undefined} onClick={onSave}>
          {status === 'error' ? m.retrySave : m.save}
        </button>
      </div>
    )
  }

  if (status === 'saving' || status === 'saved') {
    return <SaveToast key={status} status={status} />
  }

  return null
}
