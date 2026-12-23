import { createCanvas } from './components/world/canvas'
import physicsWorker from './components/physics.worker.js?worker&inline'
import { debounce, Random, hexToRGB, webgl_support } from './helpers'
import { PhysicsWorld } from './engine/PhysicsWorld'
import { createNotationArray as createNotationArrayImpl, parseDiceNotation } from './engine/NotationParser'
import { summarizeRollGroup } from './engine/ResultReader'
import { RollCancelledError, RollCollection, rejectRollCollections } from './engine/RollSession'
import { ThemeRepository } from './engine/ThemeRepository'

const defaultOptions = {
	id: `dice-canvas-${Date.now()}`, // set the canvas id
	container: null,
  enableShadows: true, // do dice cast shadows onto DiceBox mesh?
	shadowTransparency: .8,
	lightIntensity: 1,
  delay: 10, // delay between dice being generated - 0 causes stuttering and physics popping
	scale: 5, // scale the dice
	theme: 'default', // can be a hex color or a pre-defined theme such as 'purpleRock'
	preloadThemes: [],
	externalThemes: {}, // point to CDN paths
	themeColor: '#2e8555', // used for color values or named theme variants - not fully implemented yet // green: #2e8555 // yellow: #feea03
	offscreen: true, // use offscreen canvas browser feature for performance improvements - will fallback to false based on feature detection
	assetPath: '/assets/dice-box/', // path to 'ammo', 'themes' folders and web workers
	// origin: location.origin,
	origin: typeof window !== "undefined" ? window.location.origin : "",
	suspendSimulation: false
}

class WorldFacade {
	rollCollectionData = {}
	rollGroupData = {}
	rollDiceData = {}
	themeData = []
	themesLoadedData = {}
	#collectionIndex = 0
	#groupIndex = 0
	#rollIndex = 0
	#idIndex = 0
	#DiceWorld = {}
	#diceWorldPromise
	#diceWorldReject
	#DicePhysics
	#dicePhysicsPromise
	#themeRepository
	#resizeWorkers
	#initialized = false
	#disposed = false
	#webgl_support = true
	noop = () => {}

  constructor(options = {}){
		// allow for depricated config with a warning
		if (arguments.length === 2 && typeof(arguments[0] === 'string') && typeof(arguments[1] === 'object')) {
			console.warn(`You are using the old API. Dicebox constructor accepts a config object as it's only argument. Please read the v1.1.0 docs at https://fantasticdice.games/docs/usage/config`)
			options = arguments[1]
			options.container = arguments[0]
		}

		if(typeof options !== 'object') {
			throw new Error('Config options should be an object. Config reference: https://fantasticdice.games/docs/usage/config#configuration-options')
		}
		// pull out callback functions from options
		const {
			onCollision: _onCollision,
			onBeforeRoll: _onBeforeRoll,
			onDieComplete: _onDieComplete,
			onRollComplete: _onRollComplete,
			onRemoveComplete: _onRemoveComplete,
			onThemeConfigLoaded: _onThemeConfigLoaded,
			onThemeLoaded: _onThemeLoaded,
			...boxOptions
		} = options

		// extend defaults with options
		this.config = {...defaultOptions, ...boxOptions}

		// assign callback functions
		this.onBeforeRoll = options.onBeforeRoll || this.noop
		this.onDieComplete = options.onDieComplete || this.noop
		this.onRollComplete = options.onRollComplete || this.noop
		this.onRemoveComplete = options.onRemoveComplete || this.noop
		this.onThemeLoaded = options.onThemeLoaded || this.noop
		this.onThemeConfigLoaded = options.onThemeConfigLoaded || this.noop
		this.onCollision = options.onCollision || this.noop; // Add the new collision callback


		// is webGL supported?
		if(webgl_support()){
			// if a canvas selector is provided then that will be used for the dicebox, otherwise a canvas will be created using the config.id
			this.canvas = createCanvas({
				selector: this.config.container,
				id: this.config.id
			})
			this.isVisible = true
		} else {
			this.#webgl_support = false
		}

		// themes are loaded, cached and queued by the repository, so a theme is never loaded twice
		this.#themeRepository = new ThemeRepository({
			config: () => this.config,
			loadIntoWorld: (themeConfig) => this.#DiceWorld.loadTheme(themeConfig),
			onConfigLoaded: (themeConfig) => this.onThemeConfigLoaded(themeConfig),
			onLoaded: (themeConfig) => this.onThemeLoaded(themeConfig),
			onExtends: (theme) => { this.config.theme = theme },
			assertActive: () => this.#assertActive()
		}, this.themesLoadedData)
		this.loadThemeQueue = this.#themeRepository.queue
  }

	// Load the BabylonJS World
	async #loadWorld(){

		// a promise to be fulfilled when a message comes back from DiceWorld indicating init is complete
		let onInitComplete
		this.#diceWorldPromise = new Promise((resolve, reject) => {
			onInitComplete = resolve
			this.#diceWorldReject = reject
		})
		// the error is handled in init, which may not be waiting for this promise yet
		this.#diceWorldPromise.catch(this.noop)

    if(!this.#webgl_support){
      console.warn('This browser does not support WebGL which is required for 3D rendering. Falling back to random number generator')
      const WorldNone = await import('./components/world.none').then(module => module.default)
			this.#assertActive()
      this.#DiceWorld = new WorldNone({
				canvas: this.canvas,
				options: this.config,
				onInitComplete
			})
    }
		else if ("OffscreenCanvas" in window && "transferControlToOffscreen" in this.canvas && this.config.offscreen) {
			// Ok to use offscreen canvas - transfer control offscreen
			const WorldOffscreen = await import('./components/world.offscreen').then(module => module.default)
			this.#assertActive()
			// WorldOffscreen is just a container class that passes all method calls to the Offscreen Canvas worker
			this.#DiceWorld = new WorldOffscreen({
				canvas: this.canvas,
				options: this.config,
				onInitComplete
			})
		} else {
			if(this.config.offscreen){
				console.warn("This browser does not support OffscreenCanvas. Using standard canvas fallback.")
				this.config.offscreen = false
			}
			// code splitting out WorldOnscreen. It's essentially the same as offscreenCanvas.worker.js but communicates with the main thread differently
			const WorldOnscreen = await import('./components/world.onscreen').then(module => module.default)
			this.#assertActive()
			this.#DiceWorld = new WorldOnscreen({
				canvas: this.canvas,
				options: this.config,
				onInitComplete
			})
		}
		this.#DiceWorld.initialized.catch(this.#diceWorldReject)
	}

	// Load the AmmoJS physics world
	#loadPhysics(){
		// initialize physics world in which AmmoJS runs
		this.#DicePhysics = new PhysicsWorld(new physicsWorker(), {
			onCollision: (body0Id, body1Id, force) => {
				if (this.onCollision) {
					this.onCollision(body0Id, body1Id, force)
				}
			},
			onError: (error) => this.#rejectPendingRolls(error)
		})
		this.#dicePhysicsPromise = this.#DicePhysics.ready
		// the error is handled in init, which may not be waiting for this promise yet
		this.#dicePhysicsPromise.catch(this.noop)
		// initialize the AmmoJS physics worker
		this.#DicePhysics.init({
			width: this.canvas.clientWidth,
			height: this.canvas.clientHeight,
			options: this.config
		})
	}
	#connectWorld(){
		const channel = new MessageChannel()
		
		// create message channel for the visual world and the physics world to communicate through
		this.#DiceWorld.connect(channel.port1)

		// create message channel for this WorldFacade class to communicate with physics world
		this.#DicePhysics.connect(channel.port2)
	}

	// fit the world to the current size of the canvas - debounced for performance
	resizeWorld(){
		if(this.#disposed) return
		if(!this.#resizeWorkers) {
			this.#resizeWorkers = debounce(() => {
				// init resizes the world itself when it is ready
				if(!this.#initialized) return
				const {clientWidth: width = 0, clientHeight: height = 0} = this.canvas || {}
				// a hidden canvas has no size, the world is resized when it is shown again
				if(!width || !height) return
				this.#DiceWorld.resize({width, height})
				this.#DicePhysics?.resize(width, height)
			})
			window.addEventListener("resize", this.#resizeWorkers)
		}
		this.#resizeWorkers()
	}

	#assertActive() {
		if(this.#disposed) {
			throw new RollCancelledError('Dice engine was disposed')
		}
	}

	#rejectPendingRolls(error) {
		rejectRollCollections(this.rollCollectionData, error)
	}

	// stop everything and free the workers, the WebGL context and the canvas. The instance can not be used afterwards
	dispose() {
		if(this.#disposed) return
		this.#disposed = true
		const error = new RollCancelledError('Dice engine was disposed')
		this.#diceWorldReject?.(error)
		this.#DicePhysics?.fail(error)
		this.#rejectPendingRolls(error)
		if(this.#resizeWorkers) {
			window.removeEventListener("resize", this.#resizeWorkers)
			this.#resizeWorkers.cancel()
		}
		this.#DicePhysics?.terminate()
		this.#DiceWorld.dispose?.()
		this.canvas?.remove()
	}

  async init() {
		this.#assertActive()
		// trigger physics first so it can load in parallel with world
    if(this.#webgl_support){
      this.#loadPhysics()
    } else {
      this.#dicePhysicsPromise = Promise.resolve()
    }
		await this.#loadWorld()

		// now that DiceWorld is ready we can attach our callbacks
		this.#DiceWorld.onRollResult = (result) => {
			const die = this.rollDiceData[result.rollId]
			// the box was cleared while this result was on its way
			if(!die) return
			const group = this.rollGroupData[die.groupId]
			const collection = this.rollCollectionData[die.collectionId]

			// map die results back to our rollData
			// since all rolls are references to this.rollDiceDate the values will be added to those objects
			group.rolls[die.rollId].value = result.value

			// increment the completed roll count for this group
			collection.completedRolls++
			// if all rolls are completed then resolve the collection promise - returning dice that were in this collection
			if(collection.completedRolls == collection.rolls.length) {
				// pull out roll.collectionId and roll.id? They're meant to be internal values
				collection.resolve(Object.values(collection.rolls).map(({
					collectionId: _collectionId,
					id: _id,
					meshName: _meshName,
					...rest
				}) => rest))
			}

			// trigger callback passing individual die result
			const {collectionId: _collectionId, id: _id, ...returnDie} = die
			this.onDieComplete(returnDie)
		}
		this.#DiceWorld.onRollError = ({rollId, message}) => {
			const die = this.rollDiceData[rollId]
			if(!die) return
			this.rollCollectionData[die.collectionId].reject(new Error(message))
		}
		this.#DiceWorld.onRollComplete = () => {
			// trigger callback passing the roll results
			this.onRollComplete(this.getRollResults())
		}

		this.#DiceWorld.onDieRemoved = (rollId) => {
			// get die information from cache
			let die = this.rollDiceData[rollId]
			if(!die) return
			const collection = this.rollCollectionData[die.removeCollectionId]
			collection.completedRolls++

			// remove this die from cache
			delete this.rollDiceData[die.rollId]

			// remove this die from it's group rolls
			const group = this.rollGroupData[die.groupId]
			delete group.rolls[die.rollId]

			// parse the group value now that the die has been removed from data
			const groupData = this.#parseGroup(die.groupId)
			// update the value and quantity values
			group.value = groupData.value
			group.qty = groupData.rollsArray.length

			// if all rolls are completed then resolve the collection promise - returning dice that were removed
			if(collection.completedRolls == collection.rolls.length) {
				collection.resolve(Object.values(collection.rolls).map(({id: _id, ...rest}) => rest))
			}
			const {
				collectionId: _collectionId,
				id: _id,
				removeCollectionId: _removeCollectionId,
				meshName: _meshName,
				...returnDie
			} = die
			this.onRemoveComplete(returnDie)
		}

    // wait for both DiceWorld and DicePhysics to initialize
		await Promise.all([this.#diceWorldPromise, this.#dicePhysicsPromise])
		this.#assertActive()
		this.#initialized = true
		this.resizeWorld()
    
    if(this.#DicePhysics){
      // set up message channels between Dice World and Dice Physics
      this.#connectWorld()
    }

		// queue load of the theme defined in the config
		await this.loadThemeQueue.push(() => this.loadTheme(this.config.theme))
		this.#assertActive()
		
		// queue load of other defined themes

		// a roll with this theme will try to load it again, so a failure is not critical here
		this.config.preloadThemes.forEach(theme => {
			this.loadThemeQueue.push(() => this.loadTheme(theme)).catch(error => console.error(error))
		})


		//TODO: this should probably return a promise
		// make this method chainable
		return this
  }

	// fetch the theme config and return a themeData object
	async getThemeConfig(theme){
		return this.#themeRepository.getConfig(theme)
	}
	async loadTheme(theme){
		return this.#themeRepository.load(theme)
	}
	// TODO: use getter and setter
	// change config options
	async updateConfig(options) {
		this.#assertActive()
		const theme = options.theme || this.config.theme
		const themeData = await this.loadThemeQueue.push(() => this.loadTheme(theme))
		this.#assertActive()

		// merge after the theme has loaded: a failed theme changes nothing and parallel updates are not lost
		const newConfig = this.config = {...this.config, ...options}
		if(themeData.hasOwnProperty("extends")){
			// set the theme to the parent theme
			newConfig.theme = themeData.extends
		}

		// pass updates to DiceWorld
		this.#DiceWorld.updateConfig(newConfig)

		// pass updates to the physics world
		this.#DicePhysics?.updateConfig(newConfig)

		// make this method chainable
		return this
	}

	setGravity(x, y, z) {
		if(this.#disposed) return this
		this.#DicePhysics?.setGravity(x, y, z)
		return this
	}

	clear() {
		if(this.#disposed) return this
		this.#rejectPendingRolls(new RollCancelledError('Roll was cancelled because the dice were cleared'))
		// reset indexes
		this.#collectionIndex = 0
		this.#groupIndex = 0
		this.#rollIndex = 0
		// #idIndex keeps growing, so late messages about removed dice never match new ones
		// reset internal data objects
		this.rollCollectionData = {}
		this.rollGroupData = {}
		this.rollDiceData = {}
		// there is nothing to clear until init is complete
		if(!this.#initialized) return this
		// clear all rendered die bodies
		this.#DiceWorld.clear()
		// clear all physics die bodies
		this.#DicePhysics?.clearDice()

		// make this method chainable
		return this
  }

	hide(className) {
		if(className){
			this.canvas.dataset.hideClass = className
			this.canvas.classList.add(className)
		} else {
			this.canvas.style.display = 'none'
		}

		this.isVisible = false;

		// make this method chainable
		return this
	}

	show() {
		const hideClass = this.canvas.dataset?.hideClass
		if(hideClass){
			delete this.canvas.dataset.hideClass
			this.canvas.classList.remove(hideClass)
		} else {
			this.canvas.style.display = 'block'
		}
		this.isVisible = true;
		this.resizeWorld();

		// make this method chainable
		return this
	}

	// TODO: pass data with roll - such as roll name. Passed back at the end in the results
	roll(notation, {theme = this.config.theme, themeColor = this.config.themeColor, newStartPoint = true, throwVector} = {}) {
		// note: to add to a roll on screen use .add method
		// reset the offscreen worker and physics worker with each new roll
		this.clear()
		return this.add(notation, {theme, themeColor, newStartPoint, throwVector})
	}

  add(notation, {theme = this.config.theme, themeColor = this.config.themeColor, newStartPoint = true, throwVector} = {}) {

		const collectionId = this.#collectionIndex++

		const collection = this.rollCollectionData[collectionId] = new RollCollection({
			id: collectionId,
			notation,
			theme,
			themeColor,
			newStartPoint,
			throwVector
		})

		this.#makeRoll(notation, collection).catch(collection.reject)

		// returns a Promise that is resolved in onRollComplete, or rejected if the roll fails or is cleared
		return collection.promise
	}

	reroll(notation, {remove = false, hide = false, newStartPoint = true} = {}) {
		// TODO: add hide if you want to keep the die result for an external parser

		// ensure notation is an array
		const rollArray = Array.isArray(notation) ? notation : [notation]

		// destructure out 'sides', 'theme', 'groupId', 'rollId' - basically just getting rid of value - could do ({value, ...rest}) => rest
		const cleanNotation = rollArray.map(({value: _value, ...rest}) => rest)

		if(remove === true){
			this.remove(cleanNotation, {hide})
		}

		// .add will return a promise that will then be returned here
		return this.add(cleanNotation, {newStartPoint})
	}

	remove(notation, {hide: _hide = false} = {}) {
		// ensure notation is an array
		const rollArray = Array.isArray(notation) ? notation : [notation]

		const collectionId = this.#collectionIndex++

		this.rollCollectionData[collectionId] = new RollCollection({
			id: collectionId,
			notation,
			rolls: rollArray,
		})

		// loop through each die to be removed
		rollArray.map(die => {
			// add the collectionId to the die so it can be looked up in the callback
			this.rollDiceData[die.rollId].removeCollectionId = collectionId
			// assign the id for this die from our cache - required for removal
			// die.id = this.rollDiceData[die.rollId].id - note: can appear in async roll result data if attached to die object
			let id = this.rollDiceData[die.rollId].id
			// remove the die from the render - don't like having to pass two ids. rollId is passed over just so it can be passed back for callback
			this.#DiceWorld.remove({id,rollId: die.rollId})
			// remove the die from the physics bodies
			this.#DicePhysics?.removeDie(id)
		})

		if(!rollArray.length) {
			this.rollCollectionData[collectionId].resolve([])
		}

		return this.rollCollectionData[collectionId].promise
	}

	// used by both .add and .roll - .roll clears the box and .add does not
	async #makeRoll(rollNotation, collection){
		this.#assertActive()
		const parsedNotation = this.createNotationArray(rollNotation, this.themesLoadedData[collection.theme]?.diceAvailable)

		this.onBeforeRoll(parsedNotation)

		let newStartPoint = collection.newStartPoint

		// load all themes before the first die is thrown, will be short circuited if previously loaded
		await Promise.all(parsedNotation.map(notation => {
			if(!notation.sides) {
				throw new Error("Improper dice notation or unable to parse notation")
			}
			const theme = notation.theme || collection.theme || this.config.theme
			return this.loadThemeQueue.push(() => this.loadTheme(theme))
		}))

		// the box was cleared while the themes were loading
		if(this.rollCollectionData[collection.id] !== collection) return

		// loop through the number of dice in the group and roll each one
		parsedNotation.forEach(notation => {
			let theme = notation.theme || collection.theme || this.config.theme
			const themeColor = notation.themeColor || collection.themeColor || this.config.themeColor
			const rolls = {}
			const hasGroupId = notation.groupId !== undefined
			let index
			
			// const {meshName, diceAvailable, diceInherited = {}, material: { type: materialType }} = this.themesLoadedData[theme]
			let meshName = this.themesLoadedData[theme].meshName
			let diceAvailable = this.themesLoadedData[theme]?.diceAvailable
			let diceExtended = this.themesLoadedData[theme].diceExtended || {}
			let materialType = this.themesLoadedData[theme]?.material?.type

			const diceExtra = Object.keys(diceExtended)

			if(diceExtra && diceExtra.includes(notation.sides)){
				theme = diceExtended[notation.sides]
				meshName = this.themesLoadedData[theme].meshName
				diceAvailable = this.themesLoadedData[theme]?.diceAvailable
				materialType = this.themesLoadedData[theme]?.material?.type
			}

			let colorSuffix = '', color

			if(materialType === "color") {
				color = hexToRGB(themeColor)
				// dat.gui uses HSB(a.k.a HSV) brightness greater than .5 and saturation less than .5
				colorSuffix = ((color.r*0.299 + color.g*0.587 + color.b*0.114) > 175) ? '_dark' : '_light'
			}

			// TODO: should I validate that added dice are only joining groups of the same "sides" value - e.g.: d6's can only be added to groups when sides: 6? Probably.
			for (var i = 0, len = notation.qty; i < len; i++) {
				// id's start at zero and zero can be falsy, so we check for undefined
				let rollId = notation.rollId !== undefined ? notation.rollId : this.#rollIndex++
				let id = notation.id !== undefined ? notation.id : this.#idIndex++
				index = hasGroupId ? notation.groupId : this.#groupIndex

        // when a roll object is passed in, notation.sides could be an integer - convert the die type to include the "d" prefix so it will match the model names
				const dieType = Number.isInteger(notation.sides) ? `d${notation.sides}` : notation.sides

        // when a roll string is passed in, notation.sides will be a string - convert it to an integer so it will match the object data type of a notation object
        if(/^d[1-9]{1}[0-9]{0,1}0?$/.test(notation.sides)){
          notation.sides =  parseInt(notation.sides.replace('d', ''))
        }

				const roll = {
					sides: notation.sides,
					data: notation.data,
					dieType,
					groupId: index,
					collectionId: collection.id,
					rollId,
					id,
					theme,
					themeColor,
					meshName
				}

				rolls[rollId] = roll
				this.rollDiceData[rollId] = roll
				collection.rolls.push(this.rollDiceData[rollId])

				// TODO: eliminate the 'd' for more flexible naming such as 'fate' - ensure numbers are strings
				if (roll.sides === 'fate' && (!diceAvailable.includes(dieType) && !diceExtra.includes(dieType)) || roll.sides === 'fate' && !this.#webgl_support){
					console.warn(`fate die unavailable in '${theme}' theme. Using fallback.`)
					const min = -1
					const max = 1
					roll.value = Random.range(min,max)
					this.#DiceWorld.addNonDie(roll)
				} else if(this.config.suspendSimulation || (!diceAvailable.includes(dieType) && !diceExtra.includes(dieType)) || !this.#webgl_support){
					// check if the requested roll is available in the current theme, if not then use crypto fallback
					const warning = 
					!this.#webgl_support 
						? `This browser does not support webGL. Using random number fallback.` 
						: this.config.suspendSimulation 
							? "3D simulation suspended. Using fallback." 
							: `${roll.sides} die unavailable in '${theme}' theme. Using fallback.`
					console.warn(warning)
					const max = Number.isInteger(roll.sides) ? roll.sides : parseInt(roll.sides.replace(/\D/g,''))
					roll.value = Random.range(1, max)
					this.#DiceWorld.addNonDie(roll)
				} else {
					let extendedTheme
					if(diceExtra.includes(dieType)) {
						const extendedThemeName = diceExtended[dieType]
						extendedTheme = this.themesLoadedData[extendedThemeName]
					}
					this.#DiceWorld.add({
						...roll,
						newStartPoint,
						throwVector: collection.throwVector,
						theme: extendedTheme?.systemName || theme,
						meshName: extendedTheme?.meshName || meshName,
						colorSuffix
					})
				}

				// turn flag off
				newStartPoint = false
			}

			if(hasGroupId) {
				Object.assign(this.rollGroupData[index].rolls, rolls)
			} else {
				// save this roll group for later
				notation.rolls = rolls
				notation.id = index
				this.rollGroupData[index] = notation
				++this.#groupIndex
			}
		})

		if(!collection.rolls.length) {
			collection.resolve([])
		}
	}

	// accepts simple notations eg: 4d6
	// accepts array of notations eg: ['4d6','2d10']
	// accepts object {sides:int, qty:int}
	// accepts array of objects eg: [{sides:int, qty:int, mods:[]}]
	createNotationArray(input, diceAvailable = []){
		return createNotationArrayImpl(input, diceAvailable, {
			hasRollId: (rollId) => Object.prototype.hasOwnProperty.call(this.rollDiceData, rollId)
		})
	}
  // parse text die notation such as 2d10+3 => {qty:2, sides:'d10', modifier:3}
  parse(notation, diceAvailable) {
		return parseDiceNotation(notation, diceAvailable)
  }
	#parseGroup(groupId) {
		const rollGroup = this.rollGroupData[groupId]
		return summarizeRollGroup(rollGroup.rolls, rollGroup.modifier)
	}
	getRollResults(){
		// loop through each roll group
		return Object.entries(this.rollGroupData).map(([key,val]) => {
			// parse the group data to get the value and the rolls as an array
			const groupData = this.#parseGroup(key)
			// set the value for this roll group in this.rollGroupData
			val.value = groupData.value
			// set the qty equal to the number of rolls - this can be changed by rerolls and removals
			val.qty = groupData.rollsArray.length
			// copy the group that will be put into the return object
			const groupCopy = {...val}
			// replace the rolls object with a rolls array
			groupCopy.rolls = groupData.rollsArray
			// return the groupCopy - note: we never return this.rollGroupData
			return groupCopy
		})
	}
}


export { RollCancelledError }

export default WorldFacade