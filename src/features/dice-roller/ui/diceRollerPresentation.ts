import { SUPPORTED_DICE, type DiceSelection } from '../domain/dice'

export type DiceArenaSize = {
  width: number
  height: number
}

export const formatDiceSelection = (selection: DiceSelection): string => {
  const selected = SUPPORTED_DICE.flatMap((dice) => {
    const quantity = selection[dice]
    return quantity > 0 ? [`${quantity}${dice}`] : []
  })

  return selected.join(' + ')
}

export const getDiceBoxScale = (
  arena: DiceArenaSize,
  diceCount: number,
): number => {
  if (diceCount <= 0) return 5

  const isMobile = arena.width <= 430
  let scale: number

  if (isMobile) {
    scale = diceCount <= 3 ? 8.5 : diceCount <= 6 ? 7.5 : diceCount <= 10 ? 6.5 : 5.5
  } else {
    scale = diceCount <= 3 ? 5.5 : diceCount <= 8 ? 5 : 4.5
  }

  if (arena.width < 340) scale -= 0.5
  if (arena.height < 240) scale -= 1
  else if (arena.height < 340) scale -= 0.5

  return Math.min(9, Math.max(2, scale))
}
