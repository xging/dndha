import * as Popover from '@radix-ui/react-popover'
import type { RollHistoryEntry } from '../../services/rollHistoryStorage'
import type { ArtSkinConfig, DiceRollerLabels } from '../skins'

export type RollHistoryPanelProps = {
  entries: RollHistoryEntry[]
  labels: DiceRollerLabels
  art: ArtSkinConfig | null
  onClear: () => void
}

function formatTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function RollHistoryPanel({ entries, labels, art, onClear }: RollHistoryPanelProps) {
  return (
    <div className="dice-history">
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            className={`dice-skins-toggle${art ? ' dice-toggle--art dice-toggle--history' : ''}`}
          >
            {art ? (
              // The clock glyph is part of the square button sprite.
              <span className="dice-visually-hidden">{labels.history}</span>
            ) : (
              labels.history
            )}
          </button>
        </Popover.Trigger>

        <Popover.Content
          id="dice-history-panel"
          className={`dice-skins-panel dice-history-panel${art ? ' dice-panel--art' : ''}`}
          side="bottom"
          align="end"
          sideOffset={6}
          collisionPadding={12}
          role="group"
          aria-label="Roll history"
        >
          <div className="dice-history-header">
            <p className="dice-skins-heading">{labels.history}</p>
            {entries.length > 0 && (
              <button
                type="button"
                className="dice-history-clear"
                onClick={onClear}
              >
                {labels.historyClear}
              </button>
            )}
          </div>

          {entries.length === 0 ? (
            <p className="dice-history-empty">{labels.historyEmpty}</p>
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
        </Popover.Content>
      </Popover.Root>
    </div>
  )
}
