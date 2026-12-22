import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  describe('setTheme', () => {
    const createThemeEngine = (overrides: Partial<DiceEngineInstance> = {}): DiceEngineInstance => ({
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(async () => undefined),
      roll: vi.fn(async () => []),
      onRollComplete: null,
      onDieComplete: null,
      ...overrides,
    })

    const createContainer = () => {
      const container = document.createElement('div')
      container.id = 'dice-arena'
      document.body.append(container)
      return container
    }

    beforeEach(() => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true }) as Response))
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('awaits the theme update once and skips an unchanged theme', async () => {
      const engine = createThemeEngine()
      const adapter = createDiceEngineAdapter({ container: createContainer(), engineFactory: async () => engine })
      await adapter.initialize()

      await adapter.setTheme('rust')
      await adapter.setTheme('rust')
      await adapter.setTheme('default')

      expect(engine.updateConfig).toHaveBeenCalledTimes(2)
      expect(engine.updateConfig).toHaveBeenNthCalledWith(1, { theme: 'rust' })
      expect(engine.updateConfig).toHaveBeenNthCalledWith(2, { theme: 'default' })
    })

    it('clears existing dice before switching the theme', async () => {
      const engine = createThemeEngine()
      const adapter = createDiceEngineAdapter({ container: createContainer(), engineFactory: async () => engine })
      await adapter.initialize()

      await adapter.setTheme('gemstone')

      expect(engine.clear).toHaveBeenCalledTimes(1)
      expect(vi.mocked(engine.clear).mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(engine.updateConfig).mock.invocationCallOrder[0],
      )
    })

    it('rejects a theme change while a roll is in progress', async () => {
      const engine = createThemeEngine({
        roll: vi.fn(() => new Promise<never>(() => undefined)),
      })
      const adapter = createDiceEngineAdapter({ container: createContainer(), engineFactory: async () => engine })
      await adapter.initialize()
      void adapter.roll([{ qty: 1, sides: 6 }])

      await expect(adapter.setTheme('rust')).rejects.toBeInstanceOf(DiceEngineBusyError)
      expect(engine.updateConfig).not.toHaveBeenCalled()
    })

    it('does not touch the engine when theme assets are unavailable', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false }) as Response))
      const engine = createThemeEngine()
      const adapter = createDiceEngineAdapter({ container: createContainer(), engineFactory: async () => engine })
      await adapter.initialize()

      await expect(adapter.setTheme('rust')).rejects.toThrow('Dice theme "rust" is unavailable')
      expect(engine.updateConfig).not.toHaveBeenCalled()
    })

    it('restores the previous theme when the engine rejects the new one', async () => {
      const updateConfig = vi.fn(async (updates: { theme?: string }) => {
        if (updates.theme === 'rust') throw new Error('mesh failed')
      })
      const engine = createThemeEngine({ updateConfig })
      const adapter = createDiceEngineAdapter({ container: createContainer(), engineFactory: async () => engine })
      await adapter.initialize()

      await expect(adapter.setTheme('rust')).rejects.toThrow('mesh failed')
      expect(updateConfig).toHaveBeenLastCalledWith({ theme: 'default' })

      await adapter.setTheme('gemstone')
      expect(updateConfig).toHaveBeenCalledTimes(3)
      expect(updateConfig).toHaveBeenLastCalledWith({ theme: 'gemstone' })
    })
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

  describe('engine disposal', () => {
    const createDisposableEngine = (overrides: Partial<DiceEngineInstance> = {}): DiceEngineInstance => ({
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn(async () => []),
      dispose: vi.fn(),
      onRollComplete: null,
      onDieComplete: null,
      ...overrides,
    })

    beforeEach(() => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    })

    it('disposes the engine once', async () => {
      const engine = createDisposableEngine()
      const adapter = createDiceEngineAdapter({ container: document.createElement('div'), engineFactory: async () => engine })
      await adapter.initialize()
      adapter.dispose()
      adapter.dispose()
      expect(engine.dispose).toHaveBeenCalledTimes(1)
    })

    it('disposes an engine that was created after unmount', async () => {
      const engine = createDisposableEngine()
      const adapter = createDiceEngineAdapter({ container: document.createElement('div'), engineFactory: async () => engine })
      const initialization = adapter.initialize()
      adapter.dispose()
      await expect(initialization).rejects.toThrow('destroyed')
      expect(engine.init).not.toHaveBeenCalled()
      expect(engine.dispose).toHaveBeenCalledTimes(1)
    })

    it('starts with a new engine after a failed initialization', async () => {
      const broken = createDisposableEngine({ init: vi.fn(async () => { throw new Error('no wasm') }) })
      const engineFactory = vi.fn(async () => createDisposableEngine()).mockResolvedValueOnce(broken)
      const adapter = createDiceEngineAdapter({ container: document.createElement('div'), engineFactory })
      await expect(adapter.initialize()).rejects.toThrow('no wasm')
      expect(broken.dispose).toHaveBeenCalledTimes(1)
      await adapter.initialize()
      expect(engineFactory).toHaveBeenCalledTimes(2)
    })
  })

  it('notifies onDieSettled subscribers and stops after unsubscribe', async () => {
    const engine: DiceEngineInstance = {
      init: vi.fn(async () => undefined),
      clear: vi.fn(),
      updateConfig: vi.fn(),
      roll: vi.fn(async () => []),
      resizeWorld: vi.fn(),
      onRollComplete: null,
      onDieComplete: null,
    }
    const container = document.createElement('div')
    document.body.append(container)
    const adapter = createDiceEngineAdapter({
      container,
      engineFactory: async () => engine,
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    await adapter.initialize()

    const listener = vi.fn()
    const unsubscribe = adapter.onDieSettled!(listener)
    engine.onDieComplete?.({ sides: 6, value: 2 } as never)
    expect(listener).toHaveBeenCalledWith({ sides: 6, value: 2 })

    unsubscribe()
    engine.onDieComplete?.({ sides: 6, value: 5 } as never)
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
