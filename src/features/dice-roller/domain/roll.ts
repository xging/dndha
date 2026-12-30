import { SUPPORTED_DICE, type DiceSelection, type DiceType } from './dice'

export type DiceEngineRollObject = {
  qty: number
  sides: number
}

export type DiceRollResult = {
  type: DiceType
  value: number
}

export type EngineDieResult = {
  sides: number
  value: number
}

export type EngineRollGroup = {
  rolls: EngineDieResult[]
}

export const selectionToEngineRollObjects = (selection: DiceSelection): DiceEngineRollObject[] => {
  return SUPPORTED_DICE.flatMap((type) => {
    const qty = selection[type]
    if (qty === 0) return []
    return [{ qty, sides: Number(type.slice(1)) }]
  })
}

export const normalizeEngineResults = (groups: EngineRollGroup[]): DiceRollResult[] => {
  return groups.flatMap((group) =>
    group.rolls.map((die) => ({
      type: `d${die.sides}` as DiceType,
      value: die.value,
    })),
  )
}

export const calculateTotal = (results: DiceRollResult[]): number => {
  return results.reduce((total, result) => total + result.value, 0)
}
