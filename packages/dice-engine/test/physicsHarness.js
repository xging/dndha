import { readFileSync } from 'node:fs'
import path from 'node:path'
import { vi } from 'vitest'

const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../../public')
export const ASSET_PATH = '/assets/dice-box/'

export const readAsset = (relativePath) => readFileSync(path.join(PUBLIC_DIR, ASSET_PATH, relativePath))
export const readMeshFile = (relativePath) => JSON.parse(readAsset(`themes/${relativePath}`).toString('utf8'))

// mulberry32: small deterministic replacement for Math.random
export const createRandom = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/**
 * Runs the real physics worker (real Ammo WASM) in Node, driven only by its message protocol,
 * so the same tests keep working when the inside of the worker is rewritten.
 */
export const createPhysicsHarness = async ({ options = {}, meshFile = 'default/default.json', meshName = 'default' } = {}) => {
	vi.resetModules()
	vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 })
	const posted = []
	const scope = { postMessage: (message) => posted.push(message), onmessage: null }
	vi.stubGlobal('self', scope)
	vi.stubGlobal('fetch', async (url) => {
		const file = String(url).split(ASSET_PATH)[1]
		return new Response(readAsset(file), { headers: { 'content-type': 'application/wasm' } })
	})

	// Count native objects: Ammo never frees them on its own.
	const memory = { alive: 0, bodies: [] }
	vi.doMock('../src/ammo/ammo.wasm.es.js', async (importOriginal) => {
		const { default: AmmoJS } = await importOriginal()
		return {
			// `new` on a function that returns an object yields that object: here a promise of the module.
			default: function (ammoOptions) {
				return instrument(new AmmoJS(ammoOptions))
			},
		}
		async function instrument(loading) {
			const Ammo = await loading
			Object.keys(Ammo).filter((name) => /^bt[A-Z]/.test(name)).forEach((name) => {
				Ammo[name] = new Proxy(Ammo[name], {
					construct(target, args) {
						const instance = new target(...args)
						memory.alive++
						if (name === 'btRigidBody') memory.bodies.push(instance)
						return instance
					},
				})
			})
			const destroy = Ammo.destroy
			Ammo.destroy = (instance) => {
				destroy(instance)
				memory.alive--
			}
			return Ammo
		}
	})

	await import('../src/components/physics.worker.js')
	const send = (data, ports = []) => scope.onmessage({ data, ports })
	send({
		action: 'init',
		width: 900,
		height: 600,
		options: { origin: PUBLIC_DIR, assetPath: ASSET_PATH, scale: 5, throwForce: 5, startingHeight: 8, ...options },
	})
	await vi.waitFor(() => {
		if (!posted.some(({ action }) => action === 'init-complete')) throw new Error('physics is not ready')
	}, { timeout: 5000 })

	// The buffer is really transferred, so the side that does not own it sees byteLength 0 as in the browser.
	const updates = []
	const port = {
		onmessage: null,
		postMessage: ({ action, diceBuffer }) => {
			updates.push({ action, diceBuffer: structuredClone(diceBuffer, { transfer: [diceBuffer] }) })
		},
	}
	send({ action: 'connect' }, [port])
	const sendPort = (data) => port.onmessage({ data })
	sendPort({ action: 'initBuffer', diceBuffer: new Float32Array(8000).buffer })
	sendPort({
		action: 'loadModels',
		options: { meshName, colliders: readMeshFile(meshFile).meshes.filter(({ name }) => name.includes('collider')) },
	})

	const readDice = (diceBuffer) => {
		const view = new Float32Array(diceBuffer)
		return Array.from({ length: Math.max(0, view[0]) }, (_, index) => {
			const [id, ...pose] = view.slice(index * 8 + 1, index * 8 + 9)
			return { id, asleep: pose[0] === -1, pose }
		})
	}

	/** Adds dice and steps until everything sleeps. `frameMs` may be a function of the frame number. */
	const roll = (dice, { frameMs = 1000 / 60, maxFrames = 3000, onFrame } = {}) => {
		updates.length = 0
		dice.forEach(({ id, sides }, index) => {
			if (index === 0) sendPort({ action: 'resumeSimulation', newStartPoint: true })
			sendPort({ action: 'addDie', options: { id, sides, meshName, scale: 5, newStartPoint: index === 0 } })
		})
		const settled = {}
		const poses = {}
		let frame = 0
		while (updates.length && frame < maxFrames) {
			const { diceBuffer } = updates.shift()
			const states = readDice(diceBuffer)
			states.forEach(({ id, asleep, pose }) => {
				if (asleep) settled[id] = { frame, pose: poses[id] }
				else poses[id] = pose
			})
			onFrame?.(frame, states)
			if (dice.every(({ id }) => settled[id])) {
				lastBuffer = diceBuffer
				break
			}
			vi.setSystemTime(Date.now() + (typeof frameMs === 'function' ? frameMs(frame) : frameMs))
			frame++
			sendPort({ action: 'stepSimulation', diceBuffer })
		}
		return settled
	}

	let lastBuffer = null
	const clear = () => {
		send({ action: 'clearDice' })
		// The render thread hands the buffer back on its next animation frame.
		if (lastBuffer) sendPort({ action: 'stepSimulation', diceBuffer: lastBuffer })
		lastBuffer = null
	}

	return { send, sendPort, roll, clear, posted, memory }
}
