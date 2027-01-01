import { useEffect, useId, useRef, type ReactNode } from 'react'
import './Modal.css'

export type ModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  description?: string
  closeLabel?: string
  role?: 'dialog' | 'alertdialog'
}

export const Modal = ({
  open,
  onOpenChange,
  title,
  children,
  description,
  closeLabel = 'Close',
  role,
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="ds-modal"
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Tab') event.stopPropagation()
      }}
      onClose={() => {
        if (open) onOpenChange(false)
      }}
    >
      <header className="ds-modal__header">
        <h2 id={titleId} className="ds-modal__title">{title}</h2>
        <button
          type="button"
          className="ds-modal__close"
          aria-label={closeLabel}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </header>
      {description && <p id={descriptionId} className="ds-modal__description">{description}</p>}
      <div className="ds-modal__content">{children}</div>
    </dialog>
  )
}
