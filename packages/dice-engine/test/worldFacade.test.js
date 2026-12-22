import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ worlds: [], workers: [], physicsInit: 'init-complete' }))

vi.mock('../src/components/physics.worker.js?worker&inline', () => ({
	default: class {
		messages = []
		terminate = vi.fn()
		constructor() { state.workers.push(this) }
		postMessage(message) {
			this.messages.push(message)
			if (message.action === 'init' && state.physicsInit) {
				queueMicrotask(() => this.onmessage({ data: { action: state.physicsInit, message: 'no wasm' } }))
			}
		}
	},
}))

vi.mock('../src/components/world.onscreen', () => ({
	default: class {
		initialized = Promise.resolve()
		added = []
		connect = vi.fn()
		clear = vi.fn()
		resize = vi.fn()
		updateConfig = vi.fn()
		dispose = vi.fn()
		remove = vi.fn()
		loadTheme = vi.fn(async () => {})
		addNonDie = vi.fn()
		constructor({ onInitComplete }) {
			state.worlds.push(this)
			onInitComplete()
		}
		add(die) { this.added.push(die) }
	},
}))

const { default: DiceBox, RollCancelledError } = await import('../src/index')

const THEME = { diceAvailable: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'], material: { type: 'standard' }, meshFile: 'dice.json' }
const boxes = []

const createBox = (options) => {
	const box = new DiceBox({ container: '#arena', offscreen: false, ...options })
	Object.defineProperty(box.canvas, 'clientWidth', { value: 300, configurable: true })
	Object.defineProperty(box.canvas, 'clientHeight', { value: 200, configurable: true })
	boxes.push(box)
	return box
}
const initBox = async (options) => {
	const box = createBox(options)
	await box.init()
	return { box, world: state.worlds.at(-1), worker: state.workers.at(-1) }
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))

beforeEach(() => {
	document.body.innerHTML = '<div id="arena"></div>'
	state.worlds.length = 0
	state.workers.length = 0
	state.physicsInit = 'init-complete'
	vi.stubGlobal('WebGLRenderingContext', class {})
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({})
	vi.spyOn(console, 'error').mockImplementation(() => {})
	vi.stubGlobal('fetch', vi.fn(async (url) => (String(url).includes('/missing/')
		? new Response('', { status: 404 })
		: new Response(JSON.stringify(THEME), { headers: { 'content-type': 'application/json' } }))))
})

afterEach(() => {
	boxes.splice(0).forEach((box) => box.dispose())
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('rolls', () => {
	it('resolves with the value of every die', async () => {
		const { box, world } = await initBox()
		const roll = box.roll([{ qty: 2, sides: 6 }, { qty: 1, sides: 20 }])
		await flush()
		expect(world.added.map(({ dieType }) => dieType)).toEqual(['d6', 'd6', 'd20'])
		world.added.forEach(({ rollId }, index) => world.onRollResult({ rollId, value: index + 1 }))
		expect((await roll).map(({ sides, value }) => [sides, value])).toEqual([[6, 1], [6, 2], [20, 3]])
	})

	it.each([
		['invalid notation', 'abc'],
		['missing sides', [{ qty: 1 }]],
		['unknown theme', [{ qty: 1, sides: 6, theme: 'missing' }]],
	])('rejects on %s', async (_, notation) => {
		const { box } = await initBox()
		await expect(box.roll(notation)).rejects.toThrow()
	})

	it('rejects when a die can not be created or read', async () => {
		const { box, world } = await initBox()
		const roll = box.roll('1d6')
		await flush()
		world.onRollError({ rollId: world.added[0].rollId, message: 'broken mesh' })
		await expect(roll).rejects.toThrow('broken mesh')
	})

	it('rejects when the physics worker crashes', async () => {
		const { box, worker } = await initBox()
		const roll = box.roll('1d6')
		await flush()
		worker.onerror({ message: 'out of memory' })
		await expect(roll).rejects.toThrow('out of memory')
	})

	it('rejects a roll that was cleared and does not throw its dice', async () => {
		const { box, world } = await initBox()
		const roll = box.roll('1d6')
		box.clear()
		await expect(roll).rejects.toBeInstanceOf(RollCancelledError)
		await flush()
		expect(world.added).toHaveLength(0)
	})

	it('ignores results that arrive after a clear', async () => {
		const { box, world } = await initBox()
		box.roll('1d6').catch(() => {})
		await flush()
		box.clear()
		expect(() => world.onRollResult({ rollId: 0, value: 3 })).not.toThrow()
	})

	it('resolves an empty roll', async () => {
		const { box } = await initBox()
		await expect(box.roll([])).resolves.toEqual([])
	})

	it('can roll the same notation object again', async () => {
		const { box, world } = await initBox()
		const notation = [{ qty: 2, sides: 6 }]
		box.roll(notation).catch(() => {})
		await flush()
		box.roll(notation).catch(() => {})
		await flush()
		expect(new Set(world.added.map(({ id }) => id)).size).toBe(4)
		expect(notation).toEqual([{ qty: 2, sides: 6 }])
	})
})

describe('parse', () => {
	it.each([
		['2d6', { qty: 2, sides: 'd6', modifier: 0 }],
		['3D8 + 2', { qty: 3, sides: 'D8', modifier: 2 }],
		['1d20-4', { qty: 1, sides: 'd20', modifier: -4 }],
		['1d%', { qty: 1, sides: 'd100', modifier: 0, data: 'single' }],
	])('%s', async (notation, expected) => {
		expect(createBox().parse(notation, THEME.diceAvailable)).toEqual(expected)
	})
})

describe('themes and config', () => {
	it('rejects a theme that can not be loaded and keeps the current one', async () => {
		const { box } = await initBox()
		await expect(box.updateConfig({ theme: 'missing' })).rejects.toThrow('missing')
		expect(box.config.theme).toBe('default')
		await box.updateConfig({ scale: 7 })
		expect(box.config).toMatchObject({ theme: 'default', scale: 7 })
	})

	it('loads a theme again after a failure', async () => {
		const { box, world } = await initBox()
		world.loadTheme.mockRejectedValueOnce(new Error('network'))
		await expect(box.updateConfig({ theme: 'rust' })).rejects.toThrow('network')
		await box.updateConfig({ theme: 'rust' })
		expect(world.loadTheme).toHaveBeenCalledTimes(3)
	})

	it('does not lose updates made while a theme is loading', async () => {
		const { box } = await initBox()
		await Promise.all([box.updateConfig({ theme: 'rust' }), box.updateConfig({ scale: 8 })])
		expect(box.config).toMatchObject({ theme: 'rust', scale: 8 })
	})
})

describe('lifecycle', () => {
	it('rejects init when physics can not start', async () => {
		state.physicsInit = 'init-error'
		await expect(createBox().init()).rejects.toThrow('no wasm')
	})

	it('resizes on request with a single window listener', async () => {
		const addListener = vi.spyOn(window, 'addEventListener')
		const { box, world, worker } = await initBox()
		await nextFrame()
		world.resize.mockClear()
		box.resizeWorld()
		box.resizeWorld()
		await nextFrame()
		expect(world.resize).toHaveBeenCalledExactlyOnceWith({ width: 300, height: 200 })
		expect(worker.messages.at(-1)).toEqual({ action: 'resize', width: 300, height: 200 })
		expect(addListener.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)
	})

	it('does not resize to a hidden canvas', async () => {
		const { box, world } = await initBox()
		await nextFrame()
		world.resize.mockClear()
		Object.defineProperty(box.canvas, 'clientWidth', { value: 0 })
		box.resizeWorld()
		await nextFrame()
		expect(world.resize).not.toHaveBeenCalled()
	})

	it('frees everything on dispose', async () => {
		const { box, world, worker } = await initBox()
		const roll = box.roll('1d6')
		await flush()
		world.resize.mockClear()
		box.dispose()
		box.dispose()
		await expect(roll).rejects.toBeInstanceOf(RollCancelledError)
		expect(worker.terminate).toHaveBeenCalledTimes(1)
		expect(world.dispose).toHaveBeenCalledTimes(1)
		expect(document.querySelector('canvas')).toBeNull()
		window.dispatchEvent(new Event('resize'))
		await nextFrame()
		expect(world.resize).not.toHaveBeenCalled()
		await expect(box.roll('1d6')).rejects.toBeInstanceOf(RollCancelledError)
	})

	it('can be cleared and disposed while it is still loading', async () => {
		state.physicsInit = null
		const box = createBox()
		const init = box.init()
		box.clear()
		box.dispose()
		await expect(init).rejects.toBeInstanceOf(RollCancelledError)
		expect(state.workers[0].terminate).toHaveBeenCalledTimes(1)
		expect(document.querySelector('canvas')).toBeNull()
	})
})
