import { useRef, useState, type ReactNode } from 'react'
import { InfoPanel, type InfoPanelContent } from '../../InfoPanel/InfoPanel'

type SheetEditorFrameProps = {
  title: string
  children: ReactNode
  extraControls?: ReactNode
  details?: InfoPanelContent['details']
  subtitle?: string
  saveError?: string | null
  save?: () => Promise<boolean>
  onClose: () => void
}

export const SheetEditorFrame = ({
  title,
  children,
  extraControls,
  details,
  subtitle,
  saveError,
  save,
  onClose,
}: SheetEditorFrameProps) => {
  const controlsRef = useRef<HTMLDivElement>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSave = async () => {
    if (!save) return
    const controls = controlsRef.current
    if (document.activeElement instanceof HTMLElement && controls?.contains(document.activeElement)) {
      document.activeElement.blur()
    }
    const invalid = controls?.querySelector<HTMLInputElement>('input:invalid, [aria-invalid="true"]')
    if (invalid) {
      invalid.focus()
      invalid.reportValidity()
      return
    }
    setSubmitting(true)
    if (await save()) onClose()
    else setSubmitting(false)
  }

  return (
    <InfoPanel content={{ title, description: '', details, subtitle }} onClose={onClose}>
      <div className="sheet-editor-controls" ref={controlsRef}>
        {children}
        {extraControls}
      </div>
      {save && (
        <footer className="sheet-editor-footer">
          {saveError && <span role="alert">{saveError}</span>}
          <button type="button" className="sheet-btn" disabled={submitting} onClick={() => void handleSave()}>
            {submitting ? 'Saving…' : 'Save'}
          </button>
        </footer>
      )}
    </InfoPanel>
  )
}
