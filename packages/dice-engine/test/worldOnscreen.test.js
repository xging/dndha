import { afterEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
	dice: [],
	engine: {
		activeRenderLoops: [{}],
		runRenderLoop: vi.fn(),
		stopRenderLoop: vi.fn(),
		dispose: vi.fn(),
	},
	scene: {
		render: vi.fn(),
		dispose: vi.fn(),
	},
}))

vi.mock('../src/components/world/engine', () => ({
	createEngine: () => state.engine,
}))
vi.mock('../src/components/world/scene', () => ({
	createScene: () => state.scene,
}))
vi.mock('../src/components/world/camera', () => ({
	createCamera: () => ({}),
}))
vi.mock('../src/components/world/lights', () => ({
	createLights: () => ({}),
}))
vi.mock('../src/components/Container', () => ({
	default: class {},
}))
vi.mock('../src/components/ThemeLoader', () => ({
	default: class {},
}))
vi.mock('../src/components/Dice', () => ({
	default: class {
		static loadDie = vi.fn(async (options) => options)

		constructor(options) {
			this.id = options.id
			this.mesh = { metadata: {}, scaling: null }
			state.dice.push(this)
		}
	},
}))

const { default: WorldOnscreen } = await import('../src/components/world.onscreen')

afterEach(() => {
	state.dice.length = 0
	vi.clearAllMocks()
})

describe('WorldOnscreen', () => {
	it('scales a die when base scale metadata is missing', async () => {
		const options = {
			scale: 5,
			delay: 0,
			enableShadows: false,
			shadowTransparency: 0,
			lightIntensity: 1,
		}
		const world = new WorldOnscreen({
			canvas: { width: 100, height: 100 },
			width: 100,
			height: 100,
			options,
		})
		await world.initialized
		world.connect({ postMessage: vi.fn(), close: vi.fn() })
		world.add({ id: 'die-1', sides: 6, rollId: 'roll-1' })
		await vi.waitFor(() => expect(state.dice).toHaveLength(1))

		expect(() => world.updateConfig({ ...options, scale: 6 })).not.toThrow()
		expect(state.dice[0].mesh.scaling.asArray()).toEqual([6, 6, 6])

		world.dispose()
	})
})
