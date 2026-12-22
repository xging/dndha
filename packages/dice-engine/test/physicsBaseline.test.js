// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPhysicsHarness, createRandom } from './physicsHarness'

const SIDES = [4, 6, 8, 10, 12, 20, 100]
const ROLLS_PER_DIE = 5

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

// Recorded with the engine as vendored from dice-box 1.1.4. A change here means that dice roll differently:
// update the snapshot only when that is the purpose of the change.
describe('physics baseline', () => {
	it('keeps single die trajectories', async () => {
		vi.spyOn(Math, 'random').mockImplementation(createRandom(20261222))
		const physics = await createPhysicsHarness()
		let id = 0
		const rolls = SIDES.flatMap((sides) => Array.from({ length: ROLLS_PER_DIE }, () => {
			physics.clear()
			const { frame, pose } = physics.roll([{ id: ++id, sides }])[id]
			return `d${sides} frames=${frame} pose=${pose.map((value) => value.toFixed(3)).join(',')}`
		}))
		expect(rolls).toMatchSnapshot()
	})
})
