import type { DiceRollResult, DiceEngineRollObject } from '../domain/roll'

export type DiceEngineDieResult = {
  sides: number
  value: number
}

export type DiceEngineRollGroup = {
  rolls: DiceEngineDieResult[]
}

export type DiceEngineInstance = {
  init: () => Promise<unknown>
  clear: () => unknown
  roll: (notation: DiceEngineRollObject[]) => Promise<DiceEngineDieResult[]>
  resizeWorld?: () => unknown
  onRollComplete: ((results: DiceEngineRollGroup[]) => void) | null
  onDieComplete: ((result: DiceEngineDieResult) => void) | null
  canvas?: HTMLCanvasElement
}

export type DiceEngineAdapter = {
  initialize: () => Promise<void>
  roll: (notation: DiceEngineRollObject[]) => Promise<DiceRollResult[]>
  clear: () => void
  resize: () => void
  dispose: () => void
}
