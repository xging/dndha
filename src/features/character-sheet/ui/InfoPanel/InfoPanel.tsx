import { useEffect, useId, useRef, type ReactNode } from 'react'
import './InfoPanel.css'

export type InfoPanelContent = {
  title: string
  subtitle?: string
  description: string
  details?: { label: string; value: string }[]
}

export type InfoPanelProps = {
  content: InfoPanelContent | null
  onClose: () => void
  children?: ReactNode
}

export const InfoPanel = ({ content, onClose, children }: InfoPanelProps) => {
  const panel = useRef<HTMLElement>(null)
  const titleId = useId()
  const open = !!content
  useEffect(() => {
    if (!open) return
    const trigger = document.activeElement
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [open])

  useEffect(() => {
    if (!content) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [content, onClose])

  if (!content) return null

  return (
    <div className="info-panel-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="info-panel"
        role="dialog"
        aria-modal="true"
        ref={panel}
        aria-labelledby={titleId}
        onKeyDown={event => {
          if (event.key !== 'Tab') return
          const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]',
          )).filter(element => element.getClientRects().length > 0)
          const first = elements[0]
          const last = elements[elements.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="info-panel-handle" aria-hidden="true" />
        <header className="info-panel-header">
          <div>
            <h2 id={titleId} className="info-panel-title">
              {content.title}
            </h2>
            {content.subtitle && <p className="info-panel-subtitle">{content.subtitle}</p>}
          </div>
          <button
            type="button"
            className="info-panel-close"
            aria-label="Close details"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        {content.description && <p className="info-panel-description">{content.description}</p>}

        {content.details && content.details.length > 0 && (
          <dl className="info-panel-details">
            {content.details.map((item, index) => (
              <div key={`${item.label}-${index}`} className="info-panel-detail-row">
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </aside>
    </div>
  )
}
