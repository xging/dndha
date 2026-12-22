import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { createEngine } from './world/engine'
import { createScene } from './world/scene'
import { createCamera } from './world/camera'
import { createLights } from './world/lights'
import Container from './Container'
import Dice from './Dice'
import { combineD100, normalizeStandaloneValue } from '../engine/ResultReader'
import ThemeLoader from './ThemeLoader'

class WorldOnscreen {
	config
	initialized = false
	#dieCache = {}
	#count = 0
	#sleeperCount = 0
	#dieRollTimer = []
	// increased by every clear, so work that was started for an older roll can tell it is outdated
	#generation = 0
	#disposed = false
	#canvas
	#engine
	#scene
	#camera
	#lights
	#container
	#themeLoader
	#physicsWorkerPort
	#meshList = {}
	noop = () => {}
	diceBufferView = new Float32Array(8000)

	constructor(options){
		this.onInitComplete = options.onInitComplete || this.noop
		this.onThemeLoaded = options.onThemeLoaded || this.noop
		this.onRollResult = options.onRollResult || this.noop
		this.onRollComplete = options.onRollComplete || this.noop
		this.onRollError = options.onRollError || this.noop
		this.onDieRemoved = options.onDieRemoved || this.noop
		this.initialized = this.initScene(options)
	}
	
	// initialize the babylon scene
	async initScene(config) {
		this.#canvas  = config.canvas
		this.#canvas.width = config.width
		this.#canvas.height = config.height
	
		// set the config from World
		this.config = config.options
	
		// setup babylonJS scene
		this.#engine  = createEngine(this.#canvas )
		this.#scene = createScene({engine:this.#engine })
		this.#camera  = createCamera({engine:this.#engine, scene: this.#scene})
		this.#lights  = createLights({
			enableShadows: this.config.enableShadows,
			shadowTransparency: this.config.shadowTransparency,
			intensity: this.config.lightIntensity,
			scene: this.#scene
		})
	
		// create the box that provides surfaces for shadows to render on
		this.#container  = new Container({
			enableShadows: this.config.enableShadows,
			aspect: this.#canvas.width / this.#canvas.height,
			lights: this.#lights,
			scene: this.#scene
		})
		
		this.#themeLoader = new ThemeLoader({scene: this.#scene})

		// init complete - let the world know
		this.onInitComplete()
	}

	connect(port){
		this.#physicsWorkerPort = port

		this.#physicsWorkerPort.postMessage({
			action: "initBuffer",
			diceBuffer: this.diceBufferView.buffer
		}, [this.diceBufferView.buffer])

		this.#physicsWorkerPort.onmessage = (e) => {
			switch (e.data.action) {
				case "updates": // dice status/position updates from physics worker
					this.updatesFromPhysics(e.data.diceBuffer)
					break;
			
				default:
					console.error("action from physicsWorker not found in offscreen worker")
					break;
			}
		}
	}

	updateConfig(options){
		const prevConfig = this.config
		this.config = options
		// check if shadows setting has changed
		if(prevConfig.enableShadows !== this.config.enableShadows) {
			// regenerate the lights
			Object.values(this.#lights ).forEach(light => light.dispose())
			this.#lights = createLights(
				{
					enableShadows: this.config.enableShadows,
					shadowTransparency: this.config.shadowTransparency,
					intensity: this.config.lightIntensity,
					scene: this.#scene
				}
			)
		}
		if(prevConfig.scale !== this.config.scale) {
			Object.values(this.#dieCache).forEach(({mesh}) => {
				if(mesh){
					const {x = 1,y = 1,z = 1} = mesh?.metadata?.baseScale
					mesh.scaling = new Vector3(
						this.config.scale * x,
						this.config.scale * y,
						this.config.scale * z
					)
				}
			})
		}
		if(prevConfig.shadowTransparency !== this.config.shadowTransparency) {
			this.#lights.directional.shadowGenerator.darkness = this.config.shadowTransparency
		}
		if(prevConfig.lightIntensity !== this.config.lightIntensity) {
			this.#lights.directional.intensity = 0.78 * this.config.lightIntensity
			this.#lights.hemispheric.intensity = 0.45 * this.config.lightIntensity
			if(this.#lights.rim) {
				this.#lights.rim.intensity = 0.22 * this.config.lightIntensity
			}
		}
	}

	// all this does is start the render engine.
	render(newStartPoint) {
		// document.body.addEventListener('click',()=>engine.stopRenderLoop())
		this.#engine.runRenderLoop(this.renderLoop.bind(this))
		this.#physicsWorkerPort.postMessage({
			action: "resumeSimulation",
			newStartPoint
		})
	}

	renderLoop() {
		// if no dice are awake then stop the render loop and save some CPU power
		if(this.#sleeperCount && this.#sleeperCount === Object.keys(this.#dieCache).length) {
			// console.log(`no dice moving`)
			this.#engine.stopRenderLoop()

			// stop the physics engine
			this.#physicsWorkerPort.postMessage({
				action: "stopSimulation",
			})

			// trigger callback that roll is complete
			this.onRollComplete()
		}
		// otherwise keep on rendering
		else {
			this.#scene.render() // not the same as this.render()
		}
	}

	async loadTheme(options) {
		// await loadTheme(theme, this.config.origin + this.config.assetPath, this.#scene)
		const {theme, basePath, material, meshFilePath, meshName, d4FaceDown} = options
		// load the textures and create the materials needed for this theme
		await this.#themeLoader.load({theme,basePath,material})
	
		// Load the 3D meshes declared by the theme and return the collider mesh data to be passed on to the physics worker
		// don't load same models twice
		if(!Object.keys(this.#meshList).includes(meshName)){
			const colliders = await Dice.loadModels({meshFilePath,meshName,d4FaceDown}, this.#scene)

			if(!colliders.length){
				throw new Error("No colliders returned from the 3D mesh file. Low poly colliders are expected to be in the same file as the high poly dice and the mesh name contains the word 'collider'")
			}
		
			this.#physicsWorkerPort.postMessage({
				action: "loadModels",
				options: {
					colliders,
					meshName
				}
			})
			// remember it only after success, so a failed load can be repeated
			this.#meshList[meshName] = meshFilePath
		}

		this.onThemeLoaded({id: theme})
	}

	clear() {
		// dice that are still waiting to be added are not in the cache yet, so cancel them first
		this.#generation++
		this.#cancelTimers()
		this.#count = 0

		if(!Object.keys(this.#dieCache).length && !this.#sleeperCount) {
			return
		}
		if(this.diceBufferView.byteLength){
			this.diceBufferView.fill(0)
		}
		// stop anything that's currently rendering
		this.#engine.stopRenderLoop()
		// remove all dice
		Object.values(this.#dieCache).forEach(die => {
			if(die.mesh)
				die.mesh.dispose()
		})
		
		// reset storage
		this.#dieCache = {}
		this.#sleeperCount = 0

		// step the animation forward
		this.#scene.render()
	}

	#cancelTimers() {
		this.#dieRollTimer.forEach(timer=>clearTimeout(timer))
		this.#dieRollTimer = []
	}

	add(options) {
		const generation = this.#generation
		const onError = (error) => {
			if(generation === this.#generation) this.#failRoll(options.rollId, error)
		}
		// loadDie allows you to specify sides(dieType) and theme and returns the options you passed in
		Dice.loadDie(options, this.#scene).then(resp => {
			if(generation !== this.#generation) return
			// space out adding the dice so they don't lump together too much
			this.#dieRollTimer.push(setTimeout(() => {
				this.#add(resp).catch(onError)
			}, this.#count++ * this.config.delay))
		}).catch(onError)
	}

	#failRoll(rollId, error) {
		this.onRollError({rollId, message: error?.message || String(error)})
	}

	addNonDie(die){
		if(this.#engine.activeRenderLoops.length === 0) {
			this.render(false)
		}
		const {id, value, ...rest} = die
		const newDie = {
			id,
			value,
			config: rest
		}
		this.#dieCache[id] = newDie
		
		// double timeout to ensure any real dice have a chance to queue up and rollResults isn't triggered right away
		this.#dieRollTimer.push(setTimeout(()=>{
			this.#dieRollTimer.push(setTimeout(() => {
				this.handleAsleep(newDie)
			}, this.#count++ * this.config.delay))
		}, 10))
	}

	// add a die to the scene
	async #add(options) {
		const generation = this.#generation
		if(this.#engine.activeRenderLoops.length === 0) {
			this.render(options.newStartPoint)
		}
		const diceOptions = {
			...options,
			assetPath: this.config.assetPath,
			enableShadows: this.config.enableShadows,
			scale: this.config.scale,
			lights: this.#lights,
		}
		
		const newDie = new Dice(diceOptions, this.#scene)
		
		// save the die just created to the cache
		this.#dieCache[newDie.id] = newDie
		
		// tell the physics engine to roll this die type - which is a low poly collider
		this.#physicsWorkerPort.postMessage({
			action: "addDie",
			options: {
				sides: options.sides,
				scale: this.config.scale,
				id: newDie.id,
				newStartPoint: options.newStartPoint,
				throwVector: options.throwVector,
				theme: options.theme,
				meshName: options.meshName,
			}
		})
	
		// for d100's we need to add an additional d10 and pair it up with the d100 just created
		if(options.sides === 100 && options.data !== 'single') {
			// assign the new die to a property on the d100 - spread the options in order to pass a matching theme
			const d10Options = await Dice.loadDie({...diceOptions, dieType: 'd10', sides: 10, id: newDie.id + 10000}, this.#scene)
			if(generation !== this.#generation) return newDie
			newDie.d10Instance = new Dice(d10Options, this.#scene)
			// identify the parent of this d10 so we can calculate the roll result later
			newDie.d10Instance.dieParent = newDie
			// add the d10 to the cache and ask the physics worker for a collider
			this.#dieCache[`${newDie.d10Instance.id}`] = newDie.d10Instance
			this.#physicsWorkerPort.postMessage({
				action: "addDie",
				options: {
					sides: 10,
					scale: this.config.scale,
					id: newDie.d10Instance.id,
					theme: options.theme,
					meshName: options.meshName
				}
			})
		}
	
		// return the die instance
		return newDie
	
	}
	
	remove(data) {
		const die = this.#dieCache[data.id]

		if(die) {
			this.#removeFromCache(die)
			// the second die of a d100 is only known here, so its physics body has to be removed from here
			if(die.d10Instance){
				this.#removeFromCache(die.d10Instance)
				this.#physicsWorkerPort.postMessage({
					action: "removeDie",
					id: die.d10Instance.id
				})
			}
		}

		// step the animation forward
		this.#scene.render()

		this.onDieRemoved(data.rollId)
	}

	#removeFromCache(die) {
		die.mesh?.dispose()
		delete this.#dieCache[die.id]
		// dice that are still rolling have not been counted yet
		if(die.asleep) {
			this.#sleeperCount--
		}
	}
	
	updatesFromPhysics(buffer) {
		if(this.#disposed) return
		this.diceBufferView = new Float32Array(buffer)

		// loop will be based on diceBufferView[0] value which is the bodies length in physics.worker
		for (let i = 0, len = this.diceBufferView[0]; i < len; i++) {
			const bufferIndex = i * 8 + 1
			const die = this.#dieCache[`${this.diceBufferView[bufferIndex]}`]
			// the die was removed while this update was on its way
			if(!die) {
				continue
			}
			// if the first position index is -1 then this die has been flagged as asleep
			if(this.diceBufferView[bufferIndex + 1] === -1) {
				this.handleAsleep(die)
			} else {
				const px = this.diceBufferView[bufferIndex + 1]
				const py = this.diceBufferView[bufferIndex + 2]
				const pz = this.diceBufferView[bufferIndex + 3]
				const qx = this.diceBufferView[bufferIndex + 4]
				const qy = this.diceBufferView[bufferIndex + 5]
				const qz = this.diceBufferView[bufferIndex + 6]
				const qw = this.diceBufferView[bufferIndex + 7]

				die.mesh.position.set(px, py, pz)
				die.mesh.rotationQuaternion.set(qx, qy, qz, qw)
			}
		}

		// When all dice are already settled (render loop stopped), render fidget frames directly
		if (this.diceBufferView[0] > 0 && this.#sleeperCount > 0 && this.#sleeperCount === Object.keys(this.#dieCache).length) {
			this.#scene.render()
		}

		// transfer the buffer back to physics worker
		requestAnimationFrame(()=>{
			if(this.#disposed) return
			this.#physicsWorkerPort.postMessage({
				action: "stepSimulation",
				diceBuffer: this.diceBufferView.buffer
			}, [this.diceBufferView.buffer])
		})
	}
	
	// handle the position updates from the physics worker. It's a simple flat array of numbers for quick and easy transfer
	handleAsleep(die){
		// mark this die as asleep
		die.asleep = true
		// add to the sleeper count
		this.#sleeperCount++

		const d100 = die.d10Instance ? die : die.dieParent

		try {
			// get the roll result for this die
			Dice.getRollResult(die, this.#scene)
		} catch (error) {
			this.#failRoll((d100 || die).config.rollId, error)
			return
		}

		if(d100) {
			// if one of the pair is asleep and the other isn't then it falls through without getting the roll result
			// otherwise both dice in the d100 are asleep and ready to calc their roll result
			if(d100.asleep && d100.d10Instance.asleep) {
				d100.value = combineD100(d100.value, d100.d10Instance.value)
				this.onRollResult({
					rollId: d100.config.rollId,
					value : d100.value
				})
			}
			return
		}

		// turn 0's on a d10 into a 10
		die.value = normalizeStandaloneValue(die.config.sides, die.value)
		this.onRollResult({
			rollId: die.config.rollId,
			value: die.value
		})
	}
	
	resize(options) {
		// redraw the dicebox
		const width = this.#canvas.width = options.width
		const height = this.#canvas.height = options.height
		this.#container.create({aspect: width / height})
		this.#engine.resize()
		// resizing erases the canvas and the render loop does not run while all dice are asleep
		this.#scene.render()
	}

	dispose() {
		if(this.#disposed) return
		this.#disposed = true
		this.#generation++
		this.#cancelTimers()
		this.#dieCache = {}
		this.#physicsWorkerPort?.close()
		this.#engine?.stopRenderLoop()
		this.#scene?.dispose()
		this.#engine?.dispose()
	}
}

export default WorldOnscreen