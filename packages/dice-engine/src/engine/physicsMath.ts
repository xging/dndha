export type Vec3 = [number, number, number]
/** `[px, py, pz, qx, qy, qz, qw]` */
export type Pose = [number, number, number, number, number, number, number]

/** Minimum dot product between a face normal and world-down to consider a die resting flat (~18°). */
export const FLAT_COS_THRESHOLD = 0.95

/**
 * Extracts deduplicated unit outward face normals from a collider mesh.
 * Dice colliders are centered at the origin, so dot(normal, centroid) > 0 guarantees outward orientation.
 */
export const computeFaceNormals = (
	positions: readonly number[],
	indices: readonly number[],
	scaling: readonly number[] = [1, 1, 1],
): Vec3[] => {
	const [sx, sy, sz] = scaling
	const normals: Vec3[] = []

	for (let i = 0; i + 2 < indices.length; i += 3) {
		const i0 = indices[i] * 3
		const i1 = indices[i + 1] * 3
		const i2 = indices[i + 2] * 3

		const ax = positions[i0] * sx
		const ay = positions[i0 + 1] * sy
		const az = positions[i0 + 2] * sz

		const bx = positions[i1] * sx
		const by = positions[i1 + 1] * sy
		const bz = positions[i1 + 2] * sz

		const cx = positions[i2] * sx
		const cy = positions[i2 + 1] * sy
		const cz = positions[i2 + 2] * sz

		const abx = bx - ax
		const aby = by - ay
		const abz = bz - az
		const acx = cx - ax
		const acy = cy - ay
		const acz = cz - az

		let nx = aby * acz - abz * acy
		let ny = abz * acx - abx * acz
		let nz = abx * acy - aby * acx

		const len = Math.hypot(nx, ny, nz)
		if (len < 1e-8) continue
		nx /= len
		ny /= len
		nz /= len

		// Ensure outward normal using triangle centroid
		const centX = (ax + bx + cx) / 3
		const centY = (ay + by + cy) / 3
		const centZ = (az + bz + cz) / 3
		if (nx * centX + ny * centY + nz * centZ < 0) {
			nx = -nx
			ny = -ny
			nz = -nz
		}

		// Deduplicate nearly identical normals (e.g. coplanar triangles of a quad/pentagon face)
		let duplicate = false
		for (let j = 0; j < normals.length; j++) {
			const existing = normals[j]
			if (existing[0] * nx + existing[1] * ny + existing[2] * nz > 0.995) {
				duplicate = true
				break
			}
		}
		if (!duplicate) {
			normals.push([nx, ny, nz])
		}
	}

	return normals
}

/**
 * Returns the maximum dot product between any local face normal (rotated by the die's quaternion)
 * and world-down `(0, -1, 0)`. Equivalent to rotating world-down by the conjugate quaternion.
 */
export const maxFaceAlignmentDown = (
	normals: readonly Vec3[],
	qx: number,
	qy: number,
	qz: number,
	qw: number,
): number => {
	// Normalize quaternion defensively
	const qLen = Math.hypot(qx, qy, qz, qw) || 1
	const x = qx / qLen
	const y = qy / qLen
	const z = qz / qLen
	const w = qw / qLen

	// Rotate (0, -1, 0) by conjugate (-x, -y, -z, w):
	// For v = (0, -1, 0) and conjugate q* = (-x, -y, -z, w):
	// t = 2 * cross(q*.xyz, v) = 2 * (-z, 0, x) ... wait:
	// cross((-x,-y,-z), (0,-1,0)) = ((-y)*0 - (-z)*(-1), (-z)*0 - (-x)*0, (-x)*(-1) - (-y)*0) = (-z, 0, x)
	// v' = v + w * t + cross(q*.xyz, t)
	const tx = -2 * z
	const tz = 2 * x
	const dx = w * tx + (-y * tz)
	const dy = -1 + (-z * tx - -x * tz)
	const dz = w * tz + (y * tx)

	let maxDot = -1
	for (let i = 0; i < normals.length; i++) {
		const n = normals[i]
		const dot = n[0] * dx + n[1] * dy + n[2] * dz
		if (dot > maxDot) maxDot = dot
	}
	return maxDot
}

/**
 * Interpolates between two poses `[px, py, pz, qx, qy, qz, qw]` at `alpha` in `[0, 1]`
 * and writes the 7 floats into `out` starting at `offset`.
 */
export const interpolatePose = (
	prev: readonly number[],
	curr: readonly number[],
	alpha: number,
	out: Float32Array | number[],
	offset: number,
): void => {
	const t = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha
	const inv = 1 - t

	out[offset] = prev[0] * inv + curr[0] * t
	out[offset + 1] = prev[1] * inv + curr[1] * t
	out[offset + 2] = prev[2] * inv + curr[2] * t

	// Shortest-path normalized linear interpolation (nlerp) for quaternion
	let cx = curr[3]
	let cy = curr[4]
	let cz = curr[5]
	let cw = curr[6]
	const dot = prev[3] * cx + prev[4] * cy + prev[5] * cz + prev[6] * cw
	if (dot < 0) {
		cx = -cx
		cy = -cy
		cz = -cz
		cw = -cw
	}

	const qx = prev[3] * inv + cx * t
	const qy = prev[4] * inv + cy * t
	const qz = prev[5] * inv + cz * t
	const qw = prev[6] * inv + cw * t
	const len = Math.hypot(qx, qy, qz, qw) || 1

	out[offset + 3] = qx / len
	out[offset + 4] = qy / len
	out[offset + 5] = qz / len
	out[offset + 6] = qw / len
}
