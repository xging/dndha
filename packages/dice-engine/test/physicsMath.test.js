import { describe, expect, it } from 'vitest'
import {
	FLAT_COS_THRESHOLD,
	computeFaceNormals,
	interpolatePose,
	maxFaceAlignmentDown,
} from '../src/engine/physicsMath'
import { readMeshFile } from './physicsHarness'

describe('physicsMath', () => {
	it('extracts deduplicated outward normals for standard dice colliders', () => {
		const mesh = readMeshFile('default/default.json')
		const d6 = mesh.meshes.find((m) => m.name === 'd6_collider')
		const d20 = mesh.meshes.find((m) => m.name === 'd20_collider')

		expect(computeFaceNormals(d6.positions, d6.indices, d6.scaling)).toHaveLength(6)
		expect(computeFaceNormals(d20.positions, d20.indices, d20.scaling)).toHaveLength(20)
	})

	it('detects a flat die vs a die cocked on a 45-degree edge', () => {
		const cubeNormals = [
			[1, 0, 0],
			[-1, 0, 0],
			[0, 1, 0],
			[0, -1, 0],
			[0, 0, 1],
			[0, 0, -1],
		]

		// Identity rotation: (0, -1, 0) points straight down
		expect(maxFaceAlignmentDown(cubeNormals, 0, 0, 0, 1)).toBeCloseTo(1, 5)

		// 45° around Z axis: balanced on an edge, max dot is cos(45°) ≈ 0.707
		const half = Math.PI / 8
		const alignment = maxFaceAlignmentDown(cubeNormals, 0, 0, Math.sin(half), Math.cos(half))
		expect(alignment).toBeCloseTo(Math.SQRT1_2, 5)
		expect(alignment).toBeLessThan(FLAT_COS_THRESHOLD)
	})

	it('interpolates position linearly and quaternion along the shortest path', () => {
		const prev = [0, 0, 0, 0, 0, 0, 1]
		// Equivalent to identity rotated slightly, but with negated quaternion sign
		const angle = 0.2
		const curr = [10, 20, 30, 0, -Math.sin(angle / 2), 0, -Math.cos(angle / 2)]
		const out = new Float32Array(7)

		interpolatePose(prev, curr, 0.5, out, 0)

		expect(out[0]).toBeCloseTo(5, 5)
		expect(out[1]).toBeCloseTo(10, 5)
		expect(out[2]).toBeCloseTo(15, 5)
		// Shortest path means w stays near +cos(angle/4) ≈ 0.99875, not near 0
		expect(Math.abs(out[6])).toBeGreaterThan(0.99)
		expect(Math.hypot(out[3], out[4], out[5], out[6])).toBeCloseTo(1, 5)
	})
})
