import type { DiceRollResult, DiceEngineRollObject } from '../domain/roll'

export type DiceEngineDieResult = {
  sides: number
  value: number
}

export type DiceEngineRollGroup = {
  rolls: DiceEngineDieResult[]
}

export const DICE_THEME_NAMES = ['default', 'rust', 'gemstone', 'diceOfRolling', 'hellforged', 'iceforged', 'color-pop', 'ink-dice'] as const

export type DiceThemeName = (typeof DICE_THEME_NAMES)[number]

export type DiceThrowVector = {
  x: number
  z: number
}

export type DiceCollisionEvent = {
  body0Id: unknown
  body1Id: unknown
  force: number
}

export type DiceEngineInstance = {
  init: () => Promise<unknown>
  clear: () => unknown
  updateConfig: (updates: { scale?: number; theme?: string }) => unknown
  roll: (notation: DiceEngineRollObject[], options?: { throwVector?: DiceThrowVector }) => Promise<DiceEngineDieResult[]>
  setGravity?: (x: number, y: number, z: number) => unknown
  resizeWorld?: () => unknown
  dispose?: () => void
  onRollComplete: ((results: DiceEngineRollGroup[]) => void) | null
  onDieComplete: ((result: DiceEngineDieResult) => void) | null
  onCollision?: ((body0Id: unknown, body1Id: unknown, force: number) => void) | null
  canvas?: HTMLCanvasElement
}

export type DiceEngineAdapter = {
  initialize: () => Promise<void>
  setScale: (scale: number) => Promise<void>
  setTheme: (theme: DiceThemeName) => Promise<void>
  roll: (notation: DiceEngineRollObject[], options?: { throwVector?: DiceThrowVector }) => Promise<DiceRollResult[]>
  setGravity?: (x: number, y: number, z: number) => void
  clear: () => void
  resize: () => void
  dispose: () => void
  // Optional: fires once per die when the engine reports it has come to rest.
  onDieSettled?: (listener: (die: DiceEngineDieResult) => void) => () => void
  // Optional: fires when physics reports a collision above threshold.
  onCollision?: (listener: (event: DiceCollisionEvent) => void) => () => void
}
