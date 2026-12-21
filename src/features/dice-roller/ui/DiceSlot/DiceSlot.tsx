import type { DiceType } from '../../domain/dice'
import { DiceIcon } from '../DiceIcon'
import { SkinDieArt } from '../SkinArt'
import type { ArtSkinConfig } from '../skins'

export type DiceSlotProps = {
  dice: DiceType
  quantity: number
  disabled: boolean
  atLimit: boolean
  addLabel: string
  removeLabel: string
  quantityLabel: string
  art?: ArtSkinConfig | null
  onAdd: (dice: DiceType) => void
  onRemove: (dice: DiceType) => void
}

export function DiceSlot({
  dice,
  quantity,
  disabled,
  atLimit,
  addLabel,
  removeLabel,
  quantityLabel,
  art = null,
  onAdd,
  onRemove,
}: DiceSlotProps) {
  const isSelected = quantity > 0

  return (
    <div className={`dice-slot${isSelected ? ' is-selected' : ''}`}>
      <button
        type="button"
        className="dice-add"
        aria-label={addLabel}
        aria-pressed={isSelected}
        disabled={disabled || atLimit}
        onClick={() => onAdd(dice)}
      >
        {art ? (
          <SkinDieArt skin={art} dice={dice} selected={isSelected} />
        ) : (
          <DiceIcon type={dice} className="dice-icon" />
        )}
        <span className="dice-label">{dice.toUpperCase()}</span>
      </button>
      <output className="dice-quantity" aria-label={quantityLabel}>
        {quantity}
      </output>
      <button
        type="button"
        className="dice-remove"
        aria-label={removeLabel}
        disabled={disabled || quantity === 0}
        onClick={() => onRemove(dice)}
      >
        −
      </button>
    </div>
  )
}
