import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import { useClickOutside } from '../../hooks/useClickOutside'
import type { RollHistoryEntry } from '../../services/rollHistoryStorage'

export type RollHistoryPanelProps = {
  entries: RollHistoryEntry[]
  isFantasy: boolean
  onClear: () => void
}

function formatTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function RollHistoryPanel({ entries, isFantasy, onClear }: RollHistoryPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelId = 'dice-history-panel'

  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(containerRef, isOpen, close)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setIsOpen(false)
    }
  }

  const toggleLabel = isFantasy ? 'История' : 'History'
  const emptyLabel = isFantasy ? 'Бросков пока нет' : 'No rolls yet'
  const clearLabel = isFantasy ? 'Очистить историю' : 'Clear History'

  return (
    <div className="dice-history" ref={containerRef}>
      <button
        type="button"
        className="dice-skins-toggle"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        {toggleLabel}
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="dice-skins-panel dice-history-panel"
          role="group"
          aria-label="Roll history"
          onKeyDown={handleKeyDown}
        >
          <div className="dice-history-header">
            <p className="dice-skins-heading">{toggleLabel}</p>
            {entries.length > 0 && (
              <button
                type="button"
                className="dice-history-clear"
                onClick={onClear}
              >
                {clearLabel}
              </button>
            )}
          </div>

          {entries.length === 0 ? (
            <p className="dice-history-empty">{emptyLabel}</p>
          ) : (
            <ol className="dice-history-list">
              {entries.map((entry) => (
                <li className="dice-history-item" key={entry.id}>
                  <span className="dice-history-notation">{entry.notation}</span>
                  <span className="dice-history-meta">
                    <strong className="dice-history-total">{entry.total}</strong>
                    <time className="dice-history-time">{formatTime(entry.timestamp)}</time>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}
