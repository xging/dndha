import { createAsyncQueue, type AsyncQueue } from './asyncQueue'
import type { DiceEngineConfigLike, ThemeConfigData } from './types'

export interface ThemeRepositoryDeps {
	/** The current engine config. Read again for every load, because config updates replace it. */
	config: () => DiceEngineConfigLike
	/** Loads the theme materials and meshes into the render world and hands its colliders to the physics worker. */
	loadIntoWorld: (themeConfig: ThemeConfigData) => Promise<void> | void
	onConfigLoaded?: (themeConfig: ThemeConfigData) => void
	onLoaded?: (themeConfig: ThemeConfigData) => void
	/** A theme may extend another one: the engine config then points at the parent theme. */
	onExtends?: (theme: string) => void
	assertActive?: () => void
}

/**
 * Loads theme configs, caches them and loads every theme into the world exactly once.
 * A theme is cached only after it loaded successfully, so a failed load can be repeated.
 */
export class ThemeRepository {
	readonly queue: AsyncQueue
	readonly cache: Record<string, ThemeConfigData>
	readonly #deps: ThemeRepositoryDeps

	constructor(deps: ThemeRepositoryDeps, cache: Record<string, ThemeConfigData> = {}) {
		this.#deps = deps
		this.cache = cache
		this.queue = createAsyncQueue()
	}

	async load(theme: string): Promise<ThemeConfigData> {
		// check the cache
		const cached = this.cache[theme]
		if (cached) {
			return cached
		}

		const themeConfig = await this.getConfig(theme)
		this.#deps.assertActive?.()
		this.#deps.onConfigLoaded?.(themeConfig)

		// pass config onto the world to load - the theme loader needs the world's scene
		await this.#deps.loadIntoWorld(themeConfig)

		// save the theme for later - only after success, so a failed theme can be loaded again
		this.cache[theme] = themeConfig

		this.#deps.onLoaded?.(themeConfig)

		return themeConfig
	}

	// fetch the theme config and return a themeData object
	async getConfig(theme: string): Promise<ThemeConfigData> {
		const engineConfig = this.#deps.config()
		const origin = engineConfig.origin ?? ''
		const assetPath = engineConfig.assetPath ?? ''
		let basePath = `${origin}${assetPath}themes/${theme}`

		if (engineConfig.externalThemes?.[theme]) {
			basePath = engineConfig.externalThemes[theme]
		}

		// fetch the theme.config file
		const themeData = (await fetch(`${basePath}/theme.config.json`).then((resp) => {
			if (resp.ok) {
				const contentType = resp.headers.get('content-type')
				if (contentType && contentType.indexOf('application/json') !== -1) {
					return resp.json()
				} else if (resp.type && resp.type === 'basic') {
					return resp.json()
				}
				// return resp
				throw new Error(`Incorrect contentType: ${contentType}. Expected "application/json" or "basic"`)
			}
			throw new Error(
				`Unable to fetch config file for theme: '${theme}'. Request rejected with status ${resp.status}: ${resp.statusText}`,
			)
		})) as ThemeConfigData

		if (!themeData) {
			throw new Error('No theme config data to work with.')
		}

		let meshName = 'default'
		let meshFilePath = `${origin}${assetPath}themes/default/default.json`

		if (themeData.hasOwnProperty('meshFile')) {
			meshName = themeData.meshFile!.replace(/(.*)\..{2,4}$/, '$1')
			meshFilePath = `${basePath}/${themeData.meshFile}`
		}

		// if diceAvailable is not specified then assume the default set of seven
		if (!themeData.hasOwnProperty('diceAvailable')) {
			throw new Error('A theme must indicate which dice are available by defining "diceAvailable".')
		}

		// extend themes
		// if a theme extends another theme then the diceAvailable will be added to the diceExtended value of the extended theme
		// the extended theme can then roll those dice as if it were part of it's own theme
		// example: diceOfRolling-fate extends diceOfRolling. You can now roll 3dfate with the theme: 'diceOfRolling'

		if (themeData.hasOwnProperty('extends')) {
			const target = await this.load(themeData.extends!)

			// can not extend a theme that extends another theme
			if (target.hasOwnProperty('extends')) {
				throw new Error('Cannot extend a theme that extends another theme.')
			}

			// add target diceAvailable into theme.diceExtended
			const newDice: Record<string, string> = {}
			themeData.diceAvailable.forEach((die) => {
				newDice[die] = themeData.systemName!
			})
			target.diceExtended = { ...target.diceExtended, ...newDice }
			// set the theme to the parent theme
			this.#deps.onExtends?.(themeData.extends!)
		}

		Object.assign(themeData, {
			basePath,
			meshFilePath,
			meshName,
			theme,
		})

		return themeData
	}
}
