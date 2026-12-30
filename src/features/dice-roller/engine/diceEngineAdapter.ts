import type { DiceEngineRollObject, DiceRollResult } from '../domain/roll'
import type {
  DiceCollisionEvent,
  DiceEngineAdapter,
  DiceEngineDieResult,
  DiceEngineInstance,
  DiceThemeName,
  DiceThrowVector,
} from './diceEngineTypes'

export const DICE_ASSET_PATH = '/assets/dice-box/'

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
  const module = await import('@dnd/dice-engine')
  const DiceBox = module.default
  return new DiceBox({
    container: `#${container.id}`,
    assetPath: DICE_ASSET_PATH,
    theme: 'default',
    offscreen: false,
    scale: 5,
    throwForce: 5,
    startingHeight: 8,
  }) as unknown as DiceEngineInstance
}

const supportsWebGL = (): boolean => {
  const canvas = document.createElement('canvas')
  return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
}

const noop = (): void => {}

export const createDiceEngineAdapter = ({
  container,
  engineFactory = defaultEngineFactory,
}: DiceEngineAdapterOptions): DiceEngineAdapter => {
  let engine: DiceEngineInstance | null = null
  let initialization: Promise<void> | null = null
  let isRolling = false
  let disposed = false
  let appliedScale: number | null = null
  let appliedTheme: DiceThemeName = 'default'
  const dieSettledListeners = new Set<(die: DiceEngineDieResult) => void>()
  const collisionListeners = new Set<(event: DiceCollisionEvent) => void>()

  const onDieSettled = (listener: (die: DiceEngineDieResult) => void): (() => void) => {
    dieSettledListeners.add(listener)
    return () => {
      dieSettledListeners.delete(listener)
    }
  }

  const onCollision = (listener: (event: DiceCollisionEvent) => void): (() => void) => {
    collisionListeners.add(listener)
    return () => {
      collisionListeners.delete(listener)
    }
  }

  const initialize = async (): Promise<void> => {
    if (disposed) return
    if (initialization) return initialization
    if (!supportsWebGL()) throw new DiceEngineWebGLError()

    initialization = (async () => {
      const createdEngine = await engineFactory(container)
      if (disposed) {
        // The feature was unmounted while the engine module was loading.
        createdEngine.dispose?.()
        throw new Error('Dice Engine has been destroyed')
      }
      engine = createdEngine
      engine.onRollComplete = noop
      engine.onDieComplete = (die) => {
        dieSettledListeners.forEach((listener) => listener(die))
      }
      engine.onCollision = (body0Id, body1Id, force) => {
        const event: DiceCollisionEvent = { body0Id, body1Id, force }
        collisionListeners.forEach((listener) => listener(event))
      }
      await engine.init()
    })()

    try {
      await initialization
    } catch (error) {
      initialization = null
      // Free the canvas and the worker, otherwise a retry would add a second canvas to the Arena.
      engine?.dispose?.()
      engine = null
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

  const setTheme = async (theme: DiceThemeName): Promise<void> => {
    if (!engine) throw new Error('Dice Engine is not initialized')
    if (isRolling) throw new DiceEngineBusyError()
    if (appliedTheme === theme) return

    // Verify the theme is reachable first, so the current dice stay on the table when it is not.
    const response = await fetch(`${DICE_ASSET_PATH}themes/${theme}/theme.config.json`)
    if (!response.ok) throw new Error(`Dice theme "${theme}" is unavailable`)

    const previousTheme = appliedTheme
    clear()
    try {
      await engine.updateConfig({ theme })
      appliedTheme = theme
    } catch (error) {
      // Restore the previous theme so later rolls keep using known-good assets.
      try {
        await engine.updateConfig({ theme: previousTheme })
      } catch {
        // Keep the original error: the revert is best-effort.
      }
      throw error
    }
  }

  const roll = async (
    notation: DiceEngineRollObject[],
    options?: { throwVector?: DiceThrowVector },
  ): Promise<DiceRollResult[]> => {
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
      const dieResults = options?.throwVector
        ? await engine.roll(notation, { throwVector: options.throwVector })
        : await engine.roll(notation)
      return dieResults.map((die) => ({
        type: `d${die.sides}` as DiceRollResult['type'],
        value: die.value,
      }))
    } finally {
      isRolling = false
    }
  }

  const setGravity = (x: number, y: number, z: number): void => {
    if (disposed) return
    engine?.setGravity?.(x, y, z)
  }

  const resize = (): void => {
    if (disposed) return
    engine?.resizeWorld?.()
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    clear()
    dieSettledListeners.clear()
    collisionListeners.clear()
    if (engine) {
      engine.onRollComplete = noop
      engine.onDieComplete = noop
      engine.onCollision = noop
      engine.dispose?.()
    }
    container.querySelectorAll('canvas').forEach((canvas) => canvas.remove())
    engine = null
    initialization = null
  }

  return { initialize, setScale, setTheme, roll, setGravity, clear, resize, dispose, onDieSettled, onCollision }
}
