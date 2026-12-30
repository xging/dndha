import { useEffect, useRef, type ReactNode } from 'react'
import { useDialogEscape } from './useDialogEscape'

export const EquipmentDialog = ({
  title,
  subtitle,
  role = 'dialog',
  onClose,
  children,
}: {
  title: string
  subtitle?: string
  role?: 'dialog' | 'alertdialog'
  onClose: () => void
  children: ReactNode
}) => {
  const panelRef = useRef<HTMLElement | null>(null)
  useDialogEscape(onClose)

  useEffect(() => {
    const previous = document.activeElement
    panelRef.current?.focus()
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return (
    <div
      className="inv-sheet-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        className="inv-details-panel equip-dialog"
        role={role}
        aria-modal="true"
        aria-label={title}
      >
        <div className="inv-details-head">
          <div className="inv-details-title-row">
            <div>
              <h3>{title}</h3>
              {subtitle && <p className="inv-details-subtitle">{subtitle}</p>}
            </div>
          </div>
          <button type="button" className="sheet-chip-btn" aria-label={`Close ${title}`} onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
