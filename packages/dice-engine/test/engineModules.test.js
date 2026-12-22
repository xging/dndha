import { afterEach, describe, expect, it, vi } from 'vitest'
import { createNotationArray, incrementRollId, parseDiceNotation } from '../src/engine/NotationParser'
import { ResultReader, combineD100, normalizeStandaloneValue, summarizeRollGroup } from '../src/engine/ResultReader'
import { RollCancelledError, RollCollection, rejectRollCollections } from '../src/engine/RollSession'
import { ThemeRepository } from '../src/engine/ThemeRepository'
import { PhysicsWorld } from '../src/engine/PhysicsWorld'
import { createAsyncQueue } from '../src/engine/asyncQueue'

const AVAILABLE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('NotationParser', () => {
	it.each([
		['2d6', { qty: 2, sides: 'd6', modifier: 0 }],
		['3D8 + 2', { qty: 3, sides: 'D8', modifier: 2 }],
		['1d20-4', { qty: 1, sides: 'd20', modifier: -4 }],
		['1d%', { qty: 1, sides: 'd100', modifier: 0, data: 'single' }],
		['2d100', { qty: 2, sides: 'd100', modifier: 0 }],
		['1d00+5', { qty: 1, sides: 'd100', modifier: 5, data: 'single' }],
	])('parseDiceNotation %s', (notation, expected) => {
		expect(parseDiceNotation(notation, AVAILABLE)).toEqual(expected)
	})

	it.each(['abc', '0d6', 'd6'])('rejects %s', (notation) => {
		expect(() => parseDiceNotation(notation, AVAILABLE)).toThrow('Invalid notation')
	})

	it('parses strings and objects and fills defaults', () => {
		expect(createNotationArray(['2d6', { sides: 20 }], AVAILABLE)).toEqual([
			{ qty: 2, sides: 'd6', modifier: 0 },
			{ qty: 1, sides: 20, modifier: 0 },
		])
	})

	it('treats a string sides of 100 as a single d100', () => {
		expect(createNotationArray([{ qty: 1, sides: '100' }], AVAILABLE)).toEqual([
			{ qty: 1, sides: 100, modifier: 0, data: 'single' },
		])
	})

	it('keeps extra fields and does not mutate the input', () => {
		const input = { qty: 2, sides: 6, custom: 'kept' }
		const [parsed] = createNotationArray(input, AVAILABLE)
		expect(parsed).toMatchObject({ qty: 2, sides: 6, custom: 'kept', modifier: 0 })
		expect(parsed).not.toBe(input)
		expect(input).toEqual({ qty: 2, sides: 6, custom: 'kept' })
	})

	it('makes a colliding roll id unique', () => {
		const taken = new Set(['2'])
		const [parsed] = createNotationArray([{ sides: 6, rollId: 2 }], AVAILABLE, {
			hasRollId: (rollId) => taken.has(String(rollId)),
		})
		expect(parsed.rollId).toBe('2.1')
		expect(incrementRollId('2.1')).toBe('2.2')
		expect(incrementRollId(3)).toBe('3.1')
	})

	it('rejects notation without sides', () => {
		expect(() => createNotationArray([{ qty: 1 }], AVAILABLE)).toThrow('missing sides')
	})
})

describe('ResultReader', () => {
	const faceMap = { d20: { 0: 20, 5: 5 }, d4: { 2: 2 } }

	it('reads face values and throws with the face and die type named', () => {
		const reader = new ResultReader(faceMap)
		expect(reader.valueForFace('d20', 5)).toBe(5)
		expect(() => reader.valueForFace('d6', 0)).toThrow('No colliderFaceMap data for d6')
		expect(() => reader.valueForFace('d20', 7)).toThrow('No value found for d20 mesh face 7')
		expect(() => reader.valueForFace('d20', undefined)).toThrow('mesh face undefined')
	})

	it('reads a d4 from below only when the theme says so', () => {
		expect(new ResultReader(faceMap).directionFor('d4')).toBe(-1)
		expect(new ResultReader(faceMap, false).directionFor('d4')).toBe(1)
		expect(new ResultReader(faceMap).directionFor('d20')).toBe(1)
	})

	it('combines a d100 pair, with 00 + 0 as 100', () => {
		expect(combineD100(0, 0)).toBe(100)
		expect(combineD100(90, 0)).toBe(90)
		expect(combineD100(40, 7)).toBe(47)
	})

	it('turns a standalone d10 zero into 10, but keeps a d100 zero', () => {
		expect(normalizeStandaloneValue(10, 0)).toBe(10)
		expect(normalizeStandaloneValue(10, 3)).toBe(3)
		expect(normalizeStandaloneValue(100, 0)).toBe(0)
	})

	it('summarizes a group without internal fields, counting unset dice as 0', () => {
		const { value, rollsArray } = summarizeRollGroup(
			{
				a: { value: 3, collectionId: 1, id: 9, meshName: 'm', sides: 6 },
				b: { value: undefined, sides: 6 },
				c: { value: Number.NaN, sides: 6 },
				d: { value: 4, sides: 6 },
			},
			-2,
		)
		expect(value).toBe(5)
		expect(rollsArray).toHaveLength(4)
		expect(rollsArray[0]).toEqual({ value: 3, sides: 6 })
	})
})

describe('RollSession', () => {
	it('resolves with the results it was given', async () => {
		const collection = new RollCollection({ id: 1, notation: '1d6', rolls: [{ sides: 6 }] })
		collection.resolve([{ sides: 6, value: 4 }])
		await expect(collection.promise).resolves.toEqual([{ sides: 6, value: 4 }])
	})

	it('does not log a cancelled roll, but logs other failures', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {})
		const cancelled = new RollCollection({ id: 1 })
		cancelled.reject(new RollCancelledError('cleared'))
		await expect(cancelled.promise).rejects.toBeInstanceOf(RollCancelledError)

		const failed = new RollCollection({ id: 2 })
		const failure = new Error('boom')
		failed.reject(failure)
		await expect(failed.promise).rejects.toBe(failure)
		expect(error).toHaveBeenCalledTimes(1)
		expect(error).toHaveBeenCalledWith(failure)
	})

	it('rejects every pending collection with the same error', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const first = new RollCollection({ id: 1 })
		const second = new RollCollection({ id: 2 })
		const error = new RollCancelledError('disposed')
		rejectRollCollections({ 1: first, 2: second }, error)
		await expect(first.promise).rejects.toBe(error)
		await expect(second.promise).rejects.toBe(error)
	})
})

describe('asyncQueue', () => {
	it('runs tasks in order and keeps going after a failure', async () => {
		const calls = []
		const queue = createAsyncQueue()
		const first = queue.push(async () => { calls.push(1); return 1 })
		const second = queue.push(async () => { calls.push(2); throw new Error('no') })
		const third = queue.push(async () => { calls.push(3); return 3 })
		await expect(second).rejects.toThrow('no')
		await expect(first).resolves.toBe(1)
		await expect(third).resolves.toBe(3)
		expect(calls).toEqual([1, 2, 3])
	})
})

describe('ThemeRepository', () => {
	const THEMES = {
		parent: { systemName: 'parent', diceAvailable: ['d6', 'd20'], material: { type: 'standard' } },
		child: { systemName: 'child', extends: 'parent', diceAvailable: ['d4'], material: { type: 'color' } },
		plain: { systemName: 'plain', meshFile: 'plain.json', diceAvailable: ['d6'], material: { type: 'standard' } },
		rustish: { systemName: 'rustish', diceAvailable: ['d6'], material: { type: 'standard' } },
		bad: { systemName: 'bad', material: { type: 'standard' } },
	}

	const createRepository = ({ loadIntoWorld } = {}) => {
		const loaded = []
		const configEvents = []
		const extendsCalls = []
		const engineConfig = { origin: 'http://assets.test', assetPath: '/dice/', externalThemes: {}, theme: 'plain' }
		const cache = {}
		const fetchMock = vi.fn(async (url) => {
			const body = THEMES[String(url).match(/themes\/([^/]+)\//)[1]]
			if (!body) return new Response('', { status: 404, statusText: 'Not Found' })
			return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
		})
		vi.stubGlobal('fetch', fetchMock)
		const repository = new ThemeRepository(
			{
				config: () => engineConfig,
				loadIntoWorld: loadIntoWorld ?? (async (themeConfig) => { loaded.push(themeConfig.theme) }),
				onConfigLoaded: (themeConfig) => configEvents.push(themeConfig.theme),
				onExtends: (theme) => { extendsCalls.push(theme); engineConfig.theme = theme },
			},
			cache,
		)
		return { repository, loaded, configEvents, extendsCalls, engineConfig, cache, fetchMock }
	}

	it('resolves paths, loads into the world once and caches in the given object', async () => {
		const { repository, loaded, cache, fetchMock } = createRepository()
		const theme = await repository.load('plain')
		expect(theme).toMatchObject({
			basePath: 'http://assets.test/dice/themes/plain',
			meshFilePath: 'http://assets.test/dice/themes/plain/plain.json',
			meshName: 'plain',
			theme: 'plain',
		})
		expect(repository.cache).toBe(cache)
		expect(cache.plain).toBe(theme)
		expect(loaded).toEqual(['plain'])
		expect(await repository.load('plain')).toBe(theme)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(loaded).toEqual(['plain'])
	})

	it('falls back to the default meshes without a meshFile', async () => {
		const { repository } = createRepository()
		const theme = await repository.load('rustish')
		expect(theme.meshName).toBe('default')
		expect(theme.meshFilePath).toBe('http://assets.test/dice/themes/default/default.json')
	})

	it('does not cache a theme that failed to load, so it can be retried', async () => {
		let attempts = 0
		const { repository, cache } = createRepository({
			loadIntoWorld: async () => {
				attempts++
				if (attempts === 1) throw new Error('network')
			},
		})
		await expect(repository.load('plain')).rejects.toThrow('network')
		expect(cache.plain).toBeUndefined()
		await repository.load('plain')
		expect(cache.plain).toBeDefined()
		expect(attempts).toBe(2)
	})

	it('loads the parent of an extending theme first and registers its dice there', async () => {
		const { repository, loaded, extendsCalls, engineConfig, cache } = createRepository()
		const theme = await repository.load('child')
		expect(loaded).toEqual(['parent', 'child'])
		expect(extendsCalls).toEqual(['parent'])
		expect(engineConfig.theme).toBe('parent')
		expect(cache.parent.diceExtended).toEqual({ d4: 'child' })
		expect(theme.theme).toBe('child')
	})

	it('rejects missing themes and themes without diceAvailable', async () => {
		const { repository, cache } = createRepository()
		await expect(repository.load('missing')).rejects.toThrow("theme: 'missing'. Request rejected with status 404")
		await expect(repository.load('bad')).rejects.toThrow('defining "diceAvailable"')
		expect(cache).toEqual({})
	})
})

describe('PhysicsWorld', () => {
	class FakeWorker {
		calls = []
		terminate = vi.fn()
		onmessage = null
		onerror = null
		postMessage(message, transfer) {
			this.calls.push({ message, transfer })
		}
	}

	it('resolves ready on init-complete and posts the init message', async () => {
		const worker = new FakeWorker()
		const client = new PhysicsWorld(worker)
		client.init({ width: 10, height: 20, options: { scale: 5 } })
		expect(worker.calls).toEqual([
			{ message: { action: 'init', width: 10, height: 20, options: { scale: 5 } }, transfer: undefined },
		])
		worker.onmessage({ data: { action: 'init-complete' } })
		await expect(client.ready).resolves.toBeUndefined()
	})

	it('rejects ready on init-error', async () => {
		const worker = new FakeWorker()
		const client = new PhysicsWorld(worker)
		const ready = expect(client.ready).rejects.toThrow('no wasm')
		worker.onmessage({ data: { action: 'init-error', message: 'no wasm' } })
		await ready
	})

	it('forwards collisions and posts typed messages', async () => {
		const onCollision = vi.fn()
		const worker = new FakeWorker()
		const client = new PhysicsWorld(worker, { onCollision })
		worker.onmessage({ data: { action: 'collision', body0Id: 1, body1Id: 'box', force: 3.5 } })
		expect(onCollision).toHaveBeenCalledWith(1, 'box', 3.5)

		const port = { name: 'port' }
		client.resize(300, 200)
		client.updateConfig({ scale: 6 })
		client.clearDice()
		client.removeDie(7)
		client.connect(port)
		expect(worker.calls.map(({ message }) => message)).toEqual([
			{ action: 'resize', width: 300, height: 200 },
			{ action: 'updateConfig', options: { scale: 6 } },
			{ action: 'clearDice' },
			{ action: 'removeDie', id: 7 },
			{ action: 'connect' },
		])
		expect(worker.calls.at(-1).transfer).toEqual([port])
	})

	it('reports worker crashes to the error callback and to ready', async () => {
		const onError = vi.fn()
		const worker = new FakeWorker()
		const client = new PhysicsWorld(worker, { onError })
		const ready = expect(client.ready).rejects.toThrow('Dice physics failed: boom')
		worker.onerror({ message: 'boom' })
		await ready
		expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Dice physics failed: boom' }))
	})

	it('fails ready on demand and terminates the worker only once', async () => {
		const worker = new FakeWorker()
		const client = new PhysicsWorld(worker)
		const ready = expect(client.ready).rejects.toThrow('disposed')
		client.fail(new Error('disposed'))
		await ready
		client.terminate()
		client.terminate()
		expect(worker.terminate).toHaveBeenCalledTimes(1)
	})
})
