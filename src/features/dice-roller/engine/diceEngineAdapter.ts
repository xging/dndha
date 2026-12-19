import type { DiceEngineRollObject, DiceRollResult } from '../domain/roll'
import type { DiceEngineAdapter, DiceEngineInstance } from './diceEngineTypes'

export type DiceEngineFactory = (container: HTMLElement) => Promise<DiceEngineInstance>

export type DiceEngineAdapterOptions = {
  container: HTMLElement
  engineFactory?: DiceEngineFactory
}

export class DiceEngineBusyError extends Error {
  constructor() {
    super('Dice Engine is already rolling')
    this.name = 'DiceEngineBusyError'
  }
}

export class DiceEngineWebGLError extends Error {
  constructor() {
    super('This browser does not support the WebGL required for 3D dice.')
    this.name = 'DiceEngineWebGLError'
  }
}

const defaultEngineFactory: DiceEngineFactory = async (container) => {
  const module = await import('@3d-dice/dice-box')
  const DiceBox = module.default
  return new DiceBox({
    container: `#${container.id}`,
    assetPath: '/assets/dice-box/',
    theme: 'default',
    offscreen: false,
    scale: 5,
    throwForce: 5,
    startingHeight: 8,
  }) as unknown as DiceEngineInstance
}

function supportsWebGL(): boolean {
  const canvas = document.createElement('canvas')
  return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
}

const noop = (): void => {}

export function createDiceEngineAdapter({
  container,
  engineFactory = defaultEngineFactory,
}: DiceEngineAdapterOptions): DiceEngineAdapter {
  let engine: DiceEngineInstance | null = null
  let initialization: Promise<void> | null = null
  let isRolling = false
  let disposed = false
  let appliedScale: number | null = null

  const initialize = async (): Promise<void> => {
    if (disposed) return
    if (initialization) return initialization
    if (!supportsWebGL()) throw new DiceEngineWebGLError()

    initialization = (async () => {
      engine = await engineFactory(container)
      engine.onRollComplete = noop
      engine.onDieComplete = noop
      await engine.init()
    })()

    try {
      await initialization
    } catch (error) {
      initialization = null
      throw error
    }
  }

  const clear = (): void => {
    engine?.clear()
  }

  const setScale = async (scale: number): Promise<void> => {
    if (!Number.isFinite(scale) || scale < 2 || scale > 9) {
      throw new RangeError('Dice Engine scale must be between 2 and 9')
    }
    if (!engine) throw new Error('Dice Engine is not initialized')
    if (appliedScale === scale) return

    // DiceBox.updateConfig is async: it waits for theme loading before the new scale reaches the world.
    await engine.updateConfig({ scale })
    appliedScale = scale
  }

  const roll = async (notation: DiceEngineRollObject[]): Promise<DiceRollResult[]> => {
    if (disposed) throw new Error('Dice Engine has been destroyed')
    if (isRolling) throw new DiceEngineBusyError()
    isRolling = true
    try {
      await initialize()
    } catch (error) {
      isRolling = false
      throw error
    }
    if (!engine) throw new Error('Dice Engine did not initialize')

    clear()
    try {
      const dieResults = await engine.roll(notation)
      return dieResults.map((die) => ({
        type: `d${die.sides}` as DiceRollResult['type'],
        value: die.value,
      }))
    } finally {
      isRolling = false
    }
  }

  const resize = (): void => {
    if (disposed) return
    engine?.resizeWorld?.()
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    clear()
    if (engine) {
      engine.onRollComplete = noop
      engine.onDieComplete = noop
    }
    container.querySelectorAll('canvas').forEach((canvas) => canvas.remove())
    engine = null
    initialization = null
  }

  return { initialize, setScale, roll, clear, resize, dispose }
}
