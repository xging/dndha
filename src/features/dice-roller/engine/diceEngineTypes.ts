import type { DiceRollResult, DiceEngineRollObject } from '../domain/roll'

export type DiceEngineDieResult = {
  sides: number
  value: number
}

export type DiceEngineRollGroup = {
  rolls: DiceEngineDieResult[]
}

export const DICE_THEME_NAMES = ['default', 'rust', 'gemstone', 'diceOfRolling', 'TestSkin', 'TestSkin2'] as const

export type DiceThemeName = (typeof DICE_THEME_NAMES)[number]

export type DiceEngineInstance = {
  init: () => Promise<unknown>
  clear: () => unknown
  updateConfig: (updates: { scale?: number; theme?: string }) => unknown
  roll: (notation: DiceEngineRollObject[]) => Promise<DiceEngineDieResult[]>
  resizeWorld?: () => unknown
  dispose?: () => void
  onRollComplete: ((results: DiceEngineRollGroup[]) => void) | null
  onDieComplete: ((result: DiceEngineDieResult) => void) | null
  canvas?: HTMLCanvasElement
}

export type DiceEngineAdapter = {
  initialize: () => Promise<void>
  setScale: (scale: number) => Promise<void>
  setTheme: (theme: DiceThemeName) => Promise<void>
  roll: (notation: DiceEngineRollObject[]) => Promise<DiceRollResult[]>
  clear: () => void
  resize: () => void
  dispose: () => void
  // Optional: fires once per die when the engine reports it has come to rest.
  onDieSettled?: (listener: (die: DiceEngineDieResult) => void) => () => void
}
