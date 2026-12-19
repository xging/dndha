import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDiceEngineAdapter, DiceEngineBusyError } from './diceEngineAdapter'
import { DiceEngineWebGLError } from './diceEngineAdapter'
import type { DiceEngineInstance } from './diceEngineTypes'

describe('Dice Engine adapter', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('initializes once and normalizes roll results', async () => {
    const engine: DiceEngineInstance = {
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn(async () => [{ sides: 6, value: 4 }, { sides: 20, value: 17 }]),
      resizeWorld: vi.fn(),
      onRollComplete: null,
      onDieComplete: null,
    }
    const container = document.createElement('div')
    container.id = 'dice-arena'
    document.body.append(container)
    const adapter = createDiceEngineAdapter({
      container,
      engineFactory: async () => engine,
    })

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)

    await adapter.initialize()
    await adapter.initialize()
    await adapter.setScale(8.5)
    const results = await adapter.roll([{ qty: 1, sides: 6 }, { qty: 1, sides: 20 }])

    expect(engine.init).toHaveBeenCalledTimes(1)
    expect(engine.updateConfig).toHaveBeenCalledWith({ scale: 8.5 })
    expect(engine.clear).toHaveBeenCalledTimes(1)
    expect(results).toEqual([
      { type: 'd6', value: 4 },
      { type: 'd20', value: 17 },
    ])
  })

  it('waits for async config updates and skips unchanged scale', async () => {
    let finishUpdate: (() => void) | undefined
    const engine: DiceEngineInstance = {
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(() => new Promise<void>((resolve) => {
        finishUpdate = resolve
      })),
      roll: vi.fn(async () => []),
      onRollComplete: null,
      onDieComplete: null,
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    const container = document.createElement('div')
    container.id = 'dice-arena'
    const adapter = createDiceEngineAdapter({ container, engineFactory: async () => engine })
    await adapter.initialize()

    let applied = false
    const pending = adapter.setScale(7.5).then(() => {
      applied = true
    })
    await Promise.resolve()
    expect(applied).toBe(false)

    finishUpdate?.()
    await pending
    expect(applied).toBe(true)

    await adapter.setScale(7.5)
    expect(engine.updateConfig).toHaveBeenCalledTimes(1)
  })

  it('blocks concurrent rolls and cleans up', async () => {
    let resolveRoll: ((value: { sides: number; value: number }[]) => void) | undefined
    const engine: DiceEngineInstance = {
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn<DiceEngineInstance['roll']>(() => new Promise((resolve) => {
        resolveRoll = resolve
      })),
      resizeWorld: vi.fn(),
      onRollComplete: null,
      onDieComplete: null,
    }
    const container = document.createElement('div')
    container.id = 'dice-arena'
    document.body.append(container)
    const canvas = document.createElement('canvas')
    container.append(canvas)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    const adapter = createDiceEngineAdapter({
      container,
      engineFactory: async () => engine,
    })

    const firstRoll = adapter.roll([{ qty: 1, sides: 6 }])
    await expect(adapter.roll([{ qty: 1, sides: 6 }])).rejects.toBeInstanceOf(DiceEngineBusyError)

    resolveRoll?.([{ sides: 6, value: 5 }])
    await firstRoll
    adapter.dispose()

    expect(engine.clear).toHaveBeenCalled()
    expect(container.querySelector('canvas')).toBeNull()
  })

  it('reports WebGL errors without creating an engine', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const engineFactory = vi.fn(async () => ({
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn(async () => []),
      onRollComplete: null,
      onDieComplete: null,
    }))
    const container = document.createElement('div')
    container.id = 'dice-arena'
    const adapter = createDiceEngineAdapter({ container, engineFactory })

    await expect(adapter.initialize()).rejects.toBeInstanceOf(DiceEngineWebGLError)
    expect(engineFactory).not.toHaveBeenCalled()
  })

  it('delegates resize to the initialized engine', async () => {
    const resizeWorld = vi.fn()
    const engine: DiceEngineInstance = {
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn(async () => []),
      resizeWorld,
      onRollComplete: null,
      onDieComplete: null,
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    const container = document.createElement('div')
    container.id = 'dice-arena'
    const adapter = createDiceEngineAdapter({
      container,
      engineFactory: async () => engine,
    })

    await adapter.initialize()
    adapter.resize()

    expect(resizeWorld).toHaveBeenCalledTimes(1)
  })
})
