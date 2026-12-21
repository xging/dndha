import { SUPPORTED_DICE, type DiceSelection, type DiceType } from '../../domain/dice'
import { DiceSlot } from '../DiceSlot'
import { SkinSwordsIcon } from '../SkinArt'
import type { ArtSkinConfig, DiceRollerLabels } from '../skins'

export type DiceDockProps = {
  selection: DiceSelection
  selectionSummary: string
  selectedCount: number
  atLimit: boolean
  canChangeSelection: boolean
  rollDisabled: boolean
  isRollingNow: boolean
  art: ArtSkinConfig | null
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
  art,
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
            art={art}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        ))}
      </div>

      <div className="dice-actions">
        <button
          type="button"
          className="dice-clear"
          aria-label={art ? labels.clear : undefined}
          onClick={onClear}
          disabled={!canChangeSelection || selectedCount === 0}
        >
          {art ? null : labels.clear}
        </button>
        <button
          type="button"
          className="dice-roll"
          onClick={onRoll}
          disabled={rollDisabled}
        >
          {art && <SkinSwordsIcon skin={art} />}
          {isRollingNow ? labels.rolling : labels.roll}
        </button>
      </div>
    </section>
  )
}
