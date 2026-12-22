import worldWorker from './offscreenCanvas.worker?worker&inline' // using vite.js worker import - this will be compiled away

class WorldOffScreen {
	initialized = false
	offscreenWorkerInit = false
	themeLoadedInit = false
	pendingThemePromises = {}
	#offscreenCanvas
	#OffscreenWorker
	// onInitComplete = () => {} // init callback
	onRollResult = () => {} // individual die callback
	onRollComplete = () => {} // roll group callback
	onRollError = () => {} // a die could not be rolled or read

	constructor(options){
		this.onInitComplete = options.onInitComplete

		// transfer control offscreen
		this.#offscreenCanvas = options.canvas.transferControlToOffscreen()

		// initialize 3D World in which BabylonJS runs
		this.#OffscreenWorker = new worldWorker()
		// need to initialize the web worker and get confirmation that initialization is complete before other scripts can run
		// set a property on the worker to a promise that is resolve when the proper message is returned from the worker
		this.#OffscreenWorker.init = new Promise((resolve, reject) => {
			this.offscreenWorkerInit = resolve
			this.#OffscreenWorker.onerror = (e) => reject(new Error(e.message || "The render worker failed"))
		})

		this.initialized = this.#initScene(options)
	}

	// initialize the babylon scene
	async #initScene(config) {
		// initialize the offscreen worker
		this.#OffscreenWorker.postMessage({
			action: "init",
			canvas: this.#offscreenCanvas,
			width: config.canvas.clientWidth,
			height: config.canvas.clientHeight,
			options: config.options,
		}, [this.#offscreenCanvas])

		// handle messages from offscreen BabylonJS World
		this.#OffscreenWorker.onmessage = (e) => {
			switch( e.data.action ) {
				case "init-complete":
					this.offscreenWorkerInit() //fulfill promise so other things can run
					break;
				case "connect-complete":
					break;
				case "theme-loaded":
					if(e.data.id){
						this.pendingThemePromises[e.data.id]?.resolve(e.data.id)
						delete this.pendingThemePromises[e.data.id]
					}
					break;
				case "theme-error":
					this.pendingThemePromises[e.data.id]?.reject(new Error(e.data.message))
					delete this.pendingThemePromises[e.data.id]
					break;
				case 'roll-error':
					this.onRollError(e.data.error)
					break;
				case 'roll-result':
					this.onRollResult(e.data.die)
					break;
				case 'roll-complete':
					this.onRollComplete()
					break;
				case 'die-removed':
					this.onDieRemoved(e.data.rollId)
					break;
			}
		}
		// await Promise.all([this.#OffscreenWorker.init])
		await this.#OffscreenWorker.init

		this.onInitComplete(true)

		return true
	}

	connect(port){
		// Setup the connection: Port 1 is for this.#OffscreenWorker
		this.#OffscreenWorker.postMessage({
			action : "connect",
			port
		},[ port ])
	}

	updateConfig(options){
		this.#OffscreenWorker.postMessage({action: "updateConfig", options});
	}

	resize(options){
		this.#OffscreenWorker.postMessage({action: "resize", options});
	}

	// WorldFacade caches loaded themes and loads them one by one, so there is never a second request for the same theme
	loadTheme(options) {
		return new Promise((resolve, reject) => {
			this.pendingThemePromises[options.theme] = {resolve, reject}
			this.#OffscreenWorker.postMessage({action: "loadTheme", options})
		})
	}

	dispose(){
		this.#OffscreenWorker.terminate()
		Object.values(this.pendingThemePromises).forEach(({reject}) => reject(new Error("Dice engine was disposed")))
		this.pendingThemePromises = {}
	}

	clear(){
		this.#OffscreenWorker.postMessage({action: "clearDice"})
	}

	add(options){
		this.#OffscreenWorker.postMessage({action: "addDie", options})
	}
	
	addNonDie(options){
		this.#OffscreenWorker.postMessage({action: "addNonDie", options})
	}

	remove(options){
		// remove the die from the render
		this.#OffscreenWorker.postMessage({action: "removeDie", options})
	}
}

export default WorldOffScreen