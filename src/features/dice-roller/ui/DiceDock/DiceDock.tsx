import { SUPPORTED_DICE, type DiceSelection, type DiceType } from '../../domain/dice'
import type { DiceRollerLabels } from '../diceSkins'
import { DiceSlot } from '../DiceSlot'
import { TrashIcon } from '../FantasyDecor'

export type DiceDockProps = {
  selection: DiceSelection
  selectionSummary: string
  selectedCount: number
  atLimit: boolean
  canChangeSelection: boolean
  rollDisabled: boolean
  isRollingNow: boolean
  isFantasy: boolean
  labels: DiceRollerLabels
  onAdd: (dice: DiceType) => void
  onRemove: (dice: DiceType) => void
  onClear: () => void
  onRoll: () => void
}

export function DiceDock({
  selection,
  selectionSummary,
  selectedCount,
  atLimit,
  canChangeSelection,
  rollDisabled,
  isRollingNow,
  isFantasy,
  labels,
  onAdd,
  onRemove,
  onClear,
  onRoll,
}: DiceDockProps) {
  return (
    <section className="dice-dock" aria-label="Dice dock">
      <p className={`dice-summary${selectionSummary ? '' : ' is-empty'}`} aria-live="polite">
        {selectionSummary || labels.summaryEmpty}
      </p>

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

      <div className="dice-actions">
        <button
          type="button"
          className="dice-clear"
          onClick={onClear}
          disabled={!canChangeSelection || selectedCount === 0}
        >
          {isFantasy && <TrashIcon />}
          {labels.clear}
        </button>
        <button
          type="button"
          className="dice-roll"
          onClick={onRoll}
          disabled={rollDisabled}
        >
          {isRollingNow ? labels.rolling : labels.roll}
        </button>
      </div>
    </section>
  )
}
