import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { isCriticalGrade } from '../../domain/rollGrade'
import type { RollHistoryEntry } from '../../services/rollHistoryStorage'
import type { DiceRollerLabels } from '../skins'
import { useModalFocus } from '../useModalFocus'

export type RollHistoryPanelProps = {
  entries: RollHistoryEntry[]
  labels: DiceRollerLabels
  isOpen: boolean
  onToggle: () => void
  onClear: () => void
}

const formatTime = (timestamp: number): string => {
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export const RollHistoryPanel = ({
  entries,
  labels,
  isOpen,
  onToggle,
  onClear,
}: RollHistoryPanelProps) => {
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false)
  const [dialogTarget, setDialogTarget] = useState<Element | null>(null)
  const historyToggleRef = useRef<HTMLButtonElement>(null)
  const confirmationRef = useRef<HTMLDivElement>(null)
  const cancelConfirmationRef = useRef<HTMLButtonElement>(null)
  const clearHistoryButtonRef = useRef<HTMLButtonElement>(null)

  const closeClearConfirmation = useCallback(() => setIsClearConfirmOpen(false), [])

  useModalFocus({
    isOpen: isClearConfirmOpen,
    containerRef: confirmationRef,
    initialFocusRef: cancelConfirmationRef,
    fallbackFocusRef: historyToggleRef,
    onClose: closeClearConfirmation,
  })

  const requestClearConfirmation = () => {
    setDialogTarget(clearHistoryButtonRef.current?.closest('.dice-roller') ?? document.body)
    setIsClearConfirmOpen(true)
  }

  const confirmClearHistory = () => {
    onClear()
    closeClearConfirmation()
  }

  const clearConfirmation = isClearConfirmOpen ? (
    <div className="dice-history-confirm-backdrop">
      <div
        ref={confirmationRef}
        className="dice-history-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dice-history-confirm-title"
        aria-describedby="dice-history-confirm-description"
        tabIndex={-1}
      >
        <h2 id="dice-history-confirm-title" className="dice-history-confirm-title">
          {labels.historyClearTitle}
        </h2>
        <p id="dice-history-confirm-description" className="dice-history-confirm-description">
          {labels.historyClearDescription}
        </p>
        <div className="dice-history-confirm-actions">
          <button
            ref={cancelConfirmationRef}
            type="button"
            className="dice-history-confirm-cancel"
            onClick={closeClearConfirmation}
          >
            {labels.historyClearCancel}
          </button>
          <button
            type="button"
            className="dice-history-confirm-action"
            onClick={confirmClearHistory}
          >
            {labels.historyClearConfirm}
          </button>
        </div>
      </div>
    </div>
  ) : null

  return (
    <>
      <section className={`dice-history-card${isOpen ? ' is-open' : ''}`} aria-label={labels.history}>
        <button
          ref={historyToggleRef}
          type="button"
          className="dice-history-toggle"
          aria-expanded={isOpen}
          aria-controls="dice-history-panel"
          onClick={onToggle}
        >
          <span className="dice-history-toggle-left">
            <svg viewBox="0 0 24 24" className="dice-history-icon" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span className="dice-history-title">{labels.history}</span>
          </span>
          <svg viewBox="0 0 24 24" className="dice-history-chevron" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {isOpen && (
          <div
            id="dice-history-panel"
            className="dice-history-body"
            role="group"
            aria-label="Roll history"
          >
            {entries.length === 0 ? (
              <p className="dice-history-empty">{labels.historyEmpty}</p>
            ) : (
              <>
                <ol className="dice-history-list">
                  {entries.map((entry) => {
                    const breakdown =
                      entry.values && entry.values.length > 1 ? entry.values.join(' + ') : null
                    const time = formatTime(entry.timestamp)
                    // Only criticals stand out in the list; low and high would turn it into noise.
                    const criticalGrade = entry.grade && isCriticalGrade(entry.grade) ? entry.grade : null
                    return (
                      <li
                        className={`dice-history-item${criticalGrade ? ` is-grade-${criticalGrade}` : ''}`}
                        key={entry.id}
                      >
                        <span className="dice-history-die" aria-hidden="true">
                          <svg viewBox="0 0 24 24" className="dice-history-die-svg">
                            <path d="M12 2 21 7v10l-9 5-9-5V7l9-5Z" />
                            <path d="m3 7 9 5 9-5" />
                            <path d="M12 12v10" />
                          </svg>
                        </span>
                        <span className="dice-history-details">
                          <span className="dice-history-notation">{entry.notation}</span>
                          <span className="dice-history-sub">
                            {criticalGrade && (
                              <span className="dice-history-grade">{labels.grades[criticalGrade]}</span>
                            )}
                            {breakdown ? `${breakdown} · ` : ''}
                            <time className="dice-history-time">{time}</time>
                          </span>
                        </span>
                        <strong className="dice-history-total">{entry.total}</strong>
                      </li>
                    )
                  })}
                </ol>

                <div className="dice-history-footer">
                  <button
                    ref={clearHistoryButtonRef}
                    type="button"
                    className="dice-history-clear"
                    onClick={requestClearConfirmation}
                  >
                    {labels.historyClear}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </section>
      {clearConfirmation && dialogTarget ? createPortal(clearConfirmation, dialogTarget) : null}
    </>
  )
}
