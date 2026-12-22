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

	it('produces the exact same final pose and settle time at 30, 60 and 120 FPS', async () => {
		const runAt = async (fps) => {
			vi.mocked(Math.random).mockImplementation(createRandom(42))
			const physics = await createPhysicsHarness()
			const start = Date.now()
			const { pose } = physics.roll([{ id: 1, sides: 20 }], { frameMs: 1000 / fps, maxFrames: 3000 })[1]
			return { timeMs: Date.now() - start, pose }
		}

		const r30 = await runAt(30)
		const r60 = await runAt(60)
		const r120 = await runAt(120)

		expect(r30.pose.map((v) => v.toFixed(4))).toEqual(r60.pose.map((v) => v.toFixed(4)))
		expect(r120.pose.map((v) => v.toFixed(4))).toEqual(r60.pose.map((v) => v.toFixed(4)))
		expect(Math.abs(r30.timeMs - r60.timeMs)).toBeLessThanOrEqual(34)
		expect(Math.abs(r120.timeMs - r60.timeMs)).toBeLessThanOrEqual(17)
	})

	it('gives a die the same wall-clock settle time on a slow 10 FPS device', async () => {
		vi.mocked(Math.random).mockImplementation(createRandom(7))
		const physics60 = await createPhysicsHarness()
		const start60 = Date.now()
		const s60 = physics60.roll([{ id: 1, sides: 10 }], { frameMs: 1000 / 60, maxFrames: 1000 })[1]
		const time60 = Date.now() - start60

		vi.mocked(Math.random).mockImplementation(createRandom(7))
		const physics10 = await createPhysicsHarness()
		const start10 = Date.now()
		const s10 = physics10.roll([{ id: 1, sides: 10 }], { frameMs: 100, maxFrames: 1000 })[1]
		const time10 = Date.now() - start10

		expect(s10.pose.map((v) => v.toFixed(4))).toEqual(s60.pose.map((v) => v.toFixed(4)))
		expect(Math.abs(time10 - time60)).toBeLessThanOrEqual(100)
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
