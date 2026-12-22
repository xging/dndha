// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ASSET_PATH, createPhysicsHarness, createRandom } from './physicsHarness'

beforeEach(() => {
	vi.spyOn(Math, 'random').mockImplementation(createRandom(7))
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	vi.useRealTimers()
	vi.doUnmock('../src/ammo/ammo.wasm.es.js')
})

describe('physics worker', () => {
	it('frees native objects after rolls, resizes and config updates', async () => {
		const physics = await createPhysicsHarness()
		const cycle = () => {
			physics.roll([{ id: 1, sides: 6 }, { id: 2, sides: 20 }, { id: 3, sides: 4 }])
			physics.clear()
			physics.send({ action: 'resize', width: 700, height: 500 })
			physics.send({ action: 'resize', width: 900, height: 600 })
			physics.send({ action: 'updateConfig', options: { scale: 6 } })
		}
		cycle()
		const before = physics.memory.alive
		cycle()
		cycle()
		expect(physics.memory.alive).toBe(before)
	})

	it('stops a settled die completely', async () => {
		const physics = await createPhysicsHarness()
		physics.roll([{ id: 1, sides: 6 }])
		const die = physics.memory.bodies.at(-1)
		expect(die.id).toBe(1)
		expect(die.getLinearVelocity().length()).toBe(0)
		expect(die.getAngularVelocity().length()).toBe(0)
	})

	it('does not freeze a die in mid-air after the tab was paused', async () => {
		const physics = await createPhysicsHarness()
		const settled = physics.roll([{ id: 1, sides: 6 }], { frameMs: (frame) => (frame === 5 ? 60_000 : 1000 / 60) })
		expect(settled[1].frame).toBeGreaterThan(30)
		expect(settled[1].pose[1]).toBeLessThan(1)
	})

	it('gives a die the same time to settle on a slow device', async () => {
		vi.mocked(Math.random).mockImplementation(createRandom(7))
		const physics = await createPhysicsHarness()
		const { frame } = physics.roll([{ id: 1, sides: 10 }], { frameMs: 100, maxFrames: 1000 })[1]
		// 5 s of wall time at 10 FPS is only about 1.1 s of simulated time.
		expect(frame).toBeGreaterThan(52)
	})

	it('removes a die that is still rolling', async () => {
		const physics = await createPhysicsHarness()
		let seenAfterRemoval = false
		physics.roll([{ id: 1, sides: 6 }, { id: 2, sides: 20 }], {
			maxFrames: 40,
			onFrame: (frame, states) => {
				if (frame === 5) physics.sendPort({ action: 'removeDie', id: 1 })
				if (frame > 6 && states.some(({ id }) => id === 1)) seenAfterRemoval = true
			},
		})
		expect(seenAfterRemoval).toBe(false)
	})

	it('keeps the walls valid while the arena is hidden', async () => {
		const physics = await createPhysicsHarness()
		physics.send({ action: 'resize', width: 0, height: 0 })
		const settled = physics.roll([{ id: 1, sides: 6 }])
		expect(settled[1].pose.every(Number.isFinite)).toBe(true)
	})

	it('reports a missing WASM file instead of hanging', async () => {
		vi.resetModules()
		const posted = []
		const scope = { postMessage: (message) => posted.push(message) }
		vi.stubGlobal('self', scope)
		vi.stubGlobal('fetch', async () => new Response('', { status: 404, statusText: 'Not Found' }))
		await import('../src/components/physics.worker.js')
		scope.onmessage({ data: { action: 'init', width: 1, height: 1, options: { origin: 'http://test', assetPath: ASSET_PATH } } })
		await vi.waitFor(() => expect(posted[0]?.action).toBe('init-error'))
		expect(posted[0].message).toContain('404')
	})
})
