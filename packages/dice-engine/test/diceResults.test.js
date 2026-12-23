import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Scene } from '@babylonjs/core/scene'
import '@babylonjs/core/Materials/standardMaterial'
import { SceneLoader } from '@babylonjs/core/Loading/sceneLoader'
import Dice, { combineD100 } from '../src/components/Dice'
import { readMeshFile } from './physicsHarness'

const MESHES = [
	{ meshName: 'default', file: 'default/default.json' },
	{ meshName: 'gemstone', file: 'gemstone/gemstone.json', d4FaceDown: false },
	{ meshName: 'smoothDice', file: 'diceOfRolling/smoothDice.json' },
	{ meshName: 'default', file: 'hellforged/default.json' },
	{ meshName: 'default', file: 'iceforged/default.json' },
	{ meshName: 'default', file: 'color-pop/default.json' },
	{ meshName: 'default', file: 'ink-dice/default.json' },
]
const DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']

const respondWith = (body) => vi.fn(async () => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }))

const loadScene = async ({ file, meshName, d4FaceDown }) => {
	vi.stubGlobal('fetch', respondWith(readMeshFile(file)))
	const scene = new Scene(new NullEngine())
	scene.themeData = {}
	const colliders = await Dice.loadModels({ meshFilePath: file, meshName, d4FaceDown }, scene)
	return { scene, colliders }
}

/** Every triangle of the collider with its outward normal, as the ray from the centre of the die meets it. */
const readFaces = (collider) => {
	const positions = collider.getVerticesData('position')
	const indices = collider.getIndices()
	return Array.from({ length: indices.length / 3 }, (_, faceId) => {
		const [a, b, c] = [0, 1, 2].map((corner) => Vector3.FromArray(positions, indices[faceId * 3 + corner] * 3).multiply(collider.scaling))
		return { faceId, center: a.add(b).add(c).scale(1 / 3) }
	})
}

const rotationTo = (from, to) => {
	const rotation = new Quaternion()
	Quaternion.FromUnitVectorsToRef(from.normalizeToNew(), to, rotation)
	return rotation
}

const readDie = (scene, meshName, dieType, rotation) => {
	const die = { id: 1, dieType, config: { meshName }, mesh: { position: new Vector3(3, 1, -2), rotationQuaternion: rotation } }
	return Dice.getRollResult(die, scene)
}

beforeAll(() => {
	SceneLoader.ShowLoadingScreen = false
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe.each(MESHES)('$file', (mesh) => {
	it('reads the value of every face of every die', async () => {
		const { scene } = await loadScene(mesh)
		const { colliderFaceMap, d4FaceDown } = scene.themeData[mesh.meshName]
		DICE.forEach((dieType) => {
			const direction = dieType === 'd4' && d4FaceDown ? Vector3.Down() : Vector3.Up()
			const values = readFaces(scene.getMeshByName(`${mesh.meshName}_${dieType}_collider`)).map(({ faceId, center }) => {
				const value = readDie(scene, mesh.meshName, dieType, rotationTo(center, direction))
				expect(value, `${dieType} face ${faceId}`).toBe(colliderFaceMap[dieType][faceId])
				return value
			})
			expect(new Set(values).size, `${dieType} values`).toBe(dieType === 'd100' ? 10 : Number(dieType.slice(1)))
		})
	})

	it('has the same number of triangles for every value', async () => {
		const { scene } = await loadScene(mesh)
		Object.entries(scene.themeData[mesh.meshName].colliderFaceMap).forEach(([dieType, faces]) => {
			const counts = {}
			Object.values(faces).forEach((value) => { counts[value] = (counts[value] ?? 0) + 1 })
			expect(new Set(Object.values(counts)).size, `${dieType}: ${JSON.stringify(counts)}`).toBe(1)
		})
	})
})

describe('dice models', () => {
	it('is ready to roll as soon as loadModels resolves', async () => {
		const { scene, colliders } = await loadScene(MESHES[0])
		expect(colliders).toHaveLength(7)
		expect(scene.getMeshByName('default_d20')).not.toBeNull()
		expect(scene.themeData.default.colliderFaceMap.d20).toBeDefined()
	})

	it('rejects when the mesh file can not be loaded', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
		const scene = new Scene(new NullEngine())
		await expect(Dice.loadModels({ meshFilePath: 'x.json', meshName: 'x' }, scene)).rejects.toThrow('404')
	})

	it('names the die that is missing in the mesh file', async () => {
		const { scene } = await loadScene(MESHES[0])
		await expect(Dice.loadDie({ sides: 7, meshName: 'default', colorSuffix: '' }, scene)).rejects.toThrow("Die 'd7' not found")
	})

	it('ignores another die that covers the face', async () => {
		const { scene } = await loadScene(MESHES[0])
		const [{ faceId, center }] = readFaces(scene.getMeshByName('default_d6_collider'))
		const cover = scene.getMeshByName('default_d20_collider').createInstance('cover')
		cover.setEnabled(true)
		cover.position = new Vector3(3, 1, -2)
		cover.scaling = cover.scaling.scale(0.2)
		const value = readDie(scene, 'default', 'd6', rotationTo(center, Vector3.Up()))
		expect(value).toBe(scene.themeData.default.colliderFaceMap.d6[faceId])
	})
})

describe('combineD100', () => {
	it.each([
		[0, 0, 100],
		[0, 7, 7],
		[90, 0, 90],
		[90, 9, 99],
		// the default mesh has 1-10 on its d10
		[0, 10, 10],
		[90, 10, 100],
	])('%i + %i = %i', (tens, ones, total) => {
		expect(combineD100(tens, ones)).toBe(total)
	})

	it.each([[0, 9], [1, 10]])('gives every number from 1 to 100 once with ones from %i to %i', (min, max) => {
		const totals = []
		for (let tens = 0; tens < 100; tens += 10) {
			for (let ones = min; ones <= max; ones++) totals.push(combineD100(tens, ones))
		}
		expect(totals.sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, index) => index + 1))
	})
})
