class WorldNone {
	config
	#canvas
	initialized = false
	#dieCache = {}
	#count = 0
	#sleeperCount = 0
	#dieRollTimer = []
	#rollCompleteTimer
	noop = () => {}
	constructor(options){
		this.onInitComplete = options.onInitComplete || this.noop
		this.onThemeLoaded = options.onThemeLoaded || this.noop
		this.onRollResult = options.onRollResult || this.noop
		this.onRollComplete = options.onRollComplete || this.noop
		this.onDieRemoved = options.onDieRemoved || this.noop
		this.initialized = this.initScene(options)
	}

	async initScene(config) {
		// set the config from World
		this.config = config.options

		// init complete - let the world know
		this.onInitComplete()
	}

	resize(){
		
	}

	loadTheme(){
		return Promise.resolve()
	}

	updateConfig(options){
		Object.assign(this.config, options)
	}

	addNonDie(die){
		clearTimeout(this.#rollCompleteTimer)
		const {id, value, ...rest} = die
		const newDie = {
			id,
			value,
			config: rest
		}
		this.#dieCache[id] = newDie
		
		this.#dieRollTimer.push(setTimeout(() => {
			this.handleAsleep(newDie)
		}, this.#count++ * this.config.delay))

		// since we don't have a render loop, we'll set an internal timer
		this.#rollCompleteTimer = setTimeout(() => {
			this.onRollComplete()
		}, 500)
	}

	add(die){
		this.addNonDie(die)
	}

	remove(data){
		// TODO: test this with exploding dice
		// delete entry
		delete this.#dieCache[data.id]
		// decrement count
		this.#sleeperCount--

		this.onDieRemoved(data.rollId)
	}

	dispose(){
		this.clear()
	}

	clear(){
		clearTimeout(this.#rollCompleteTimer)
		if(!Object.keys(this.#dieCache).length && !this.#sleeperCount) {
			return
		}

		this.#dieRollTimer.forEach(timer=>clearTimeout(timer))
		this.#dieRollTimer = []

		// remove all dice
		Object.values(this.#dieCache).forEach(die => {
			if(die.mesh)
				die.mesh.dispose()
		})
		
		// reset storage
		this.#dieCache = {}
		this.#count = 0
		this.#sleeperCount = 0
	}

	// handle the position updates from the physics worker. It's a simple flat array of numbers for quick and easy transfer
	handleAsleep(die){
		// mark this die as asleep
		die.asleep = true
		// add to the sleeper count
		this.#sleeperCount++

		// there are no meshes here: the value was already generated, including a full 1-100 for a d100
		this.onRollResult({
			rollId: die.config.rollId,
			value: die.value
		})
	}
}

export default WorldNone