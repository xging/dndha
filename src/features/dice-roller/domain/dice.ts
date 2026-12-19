export const SUPPORTED_DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const

export type DiceType = (typeof SUPPORTED_DICE)[number]

export type DiceSelection = Record<DiceType, number>

export const MAX_DICE_COUNT = 20

export function createEmptySelection(): DiceSelection {
  return {
    d4: 0,
    d6: 0,
    d8: 0,
    d10: 0,
    d12: 0,
    d20: 0,
    d100: 0,
  }
}

export function getSelectedDiceCount(selection: DiceSelection): number {
  return SUPPORTED_DICE.reduce((total, type) => total + selection[type], 0)
}

export function addDie(selection: DiceSelection, type: DiceType): DiceSelection {
  if (getSelectedDiceCount(selection) >= MAX_DICE_COUNT) return selection
  return { ...selection, [type]: selection[type] + 1 }
}

export function removeDie(selection: DiceSelection, type: DiceType): DiceSelection {
  if (selection[type] === 0) return selection
  return { ...selection, [type]: selection[type] - 1 }
}

export function clearSelection(): DiceSelection {
  return createEmptySelection()
}
