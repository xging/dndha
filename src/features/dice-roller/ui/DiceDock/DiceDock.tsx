import type { ReactNode } from 'react'
import { SUPPORTED_DICE, type DiceSelection, type DiceType } from '../../domain/dice'
import { DiceSlot } from '../DiceSlot'
import type { DiceRollerLabels } from '../skins'

export type DiceDockProps = {
  selection: DiceSelection
  selectionSummary: string
  selectedCount: number
  atLimit: boolean
  canChangeSelection: boolean
  rollDisabled: boolean
  isRollingNow: boolean
  labels: DiceRollerLabels
  settingsSlot?: ReactNode
  onAdd: (dice: DiceType) => void
  onRemove: (dice: DiceType) => void
  onClear: () => void
  onRoll: () => void
}

export const DiceDock = ({
  selection,
  selectionSummary,
  selectedCount,
  atLimit,
  canChangeSelection,
  rollDisabled,
  isRollingNow,
  labels,
  settingsSlot,
  onAdd,
  onRemove,
  onClear,
  onRoll,
}: DiceDockProps) => {
  return (
    <section className="dice-dock" aria-label="Dice dock">
      <div className="dice-selector" role="group" aria-label="Dice types">
        {SUPPORTED_DICE.map((dice) => (
          <DiceSlot
            key={dice}
            dice={dice}
            quantity={selection[dice]}
            disabled={!canChangeSelection}
            atLimit={atLimit}
            addLabel={labels.addDie(dice)}
            removeLabel={labels.removeDie(dice)}
            quantityLabel={labels.quantity(dice)}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        ))}
      </div>

      <p className={`dice-summary${selectionSummary ? '' : ' is-empty'}`} aria-live="polite">
        {selectionSummary || labels.summaryEmpty}
      </p>

      <div className="dice-actions">
        <button
          type="button"
          className="dice-icon-btn dice-clear"
          aria-label={labels.clear}
          title={labels.clear}
          onClick={onClear}
          disabled={!canChangeSelection || selectedCount === 0}
        >
          <svg viewBox="0 0 24 24" className="dice-action-svg" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        </button>

        <button
          type="button"
          className="dice-roll"
          onClick={onRoll}
          disabled={rollDisabled}
        >
          <svg viewBox="0 0 24 24" className="dice-roll-svg" aria-hidden="true">
            <path d="M12 2 21 7v10l-9 5-9-5V7l9-5Z" />
            <path d="m3 7 9 5 9-5" />
            <path d="M12 12v10" />
          </svg>
          <span>{isRollingNow ? labels.rolling : labels.roll}</span>
        </button>

        {settingsSlot}
      </div>
    </section>
  )
}
