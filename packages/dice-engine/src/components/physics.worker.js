import { lerp } from '../helpers'
import {
	FLAT_COS_THRESHOLD,
	computeFaceNormals,
	interpolatePose,
	maxFaceAlignmentDown,
} from '../engine/physicsMath'
import AmmoJS from "../ammo/ammo.wasm.es.js"

// Firefox limitation: https://github.com/vitejs/vite/issues/4586

// there's probably a better place for these variables
let bodies = []
let sleepingBodies = []
let colliders = {}
let physicsWorld
let Ammo
let worldWorkerPort
let tmpBtTrans
let sharedVector3
let width = 150
let height = 150
let aspect = 1
let stopLoop = false

const defaultOptions = {
	size: 9.5,
	startingHeight: 8,
	spinForce: 6,
	throwForce: 5,
	gravity: 1,
	mass: 1,
	friction: .8,
	restitution: .1,
	linearDamping: .5,
	angularDamping: .4,
	settleTimeout: 5000,
	// TODO: toss: "center", "edge", "allEdges"
}

// Fixed-timestep accumulator: every render frame steps Bullet in identical FIXED_TIME_STEP
// increments so trajectories and settle times match across 30 / 60 / 120 FPS.
const FIXED_TIME_STEP = 1 / 90
const FIXED_STEP_MS = FIXED_TIME_STEP * 1000
const MAX_SUB_STEPS = 10
const MAX_FRAME_MS = 100
const MAX_NUDGES = 3
const NUDGE_TIMEOUT_MS = 1500
let accumulator = 0

// options as they were passed in, config holds the values computed from them
let rawConfig = {...defaultOptions}
let config = {...defaultOptions}

// sharedVector3 is overwritten by every setVector3 call, zeroVector must never be modified
let zeroVector
let startPosition = [0, 0, 0]
let diceBufferView

self.onmessage = (e) => {
  switch (e.data.action) {
    case "rollDie":
      rollDie(e.data.sides)
      break;
    case "init":
      init(e.data).then(()=>{
        self.postMessage({
          action:"init-complete"
        })
      }).catch(error => {
        self.postMessage({
          action:"init-error",
          message: error?.message || String(error)
        })
      })
      break
    case "clearDice":
			clearDice()
      break
		case "removeDie":
			removeDie(e.data.id)
			break;
		case "resize":
			if(setDimensions(e.data.width, e.data.height)){
				addBoxToWorld(config.size, config.startingHeight + 10)
			}
			break
		case "updateConfig":
			updateConfig(e.data.options)
			break
		case "setGravity":
			physicsWorld?.setGravity(setVector3(e.data.x, e.data.y, e.data.z))
			if (Math.hypot(e.data.x, e.data.z) > 0.5 && bodies.length === 0 && sleepingBodies.length > 0) {
				wakeSettledBodies()
			}
			break
    case "connect":
      worldWorkerPort = e.ports[0]
      worldWorkerPort.onmessage = (e) => {
        switch (e.data.action) {
					case "initBuffer":
						diceBufferView = new Float32Array(e.data.diceBuffer)
						diceBufferView[0] = -1
						break;
					case "loadModels":
						// console.log('e.data', e.data)
						loadModels(e.data.options)
						break;
          case "addDie":
						// toss from all edges
						// setStartPosition()
						if(e.data.options.newStartPoint){
							setStartPosition()
						}
            const newDie = addDie(e.data.options)
						rollDie(newDie, e.data.options.throwVector)
            break;
          case "rollDie":
						// TODO: this won't work, need a die object
            rollDie(e.data.id)
            break;
					case "removeDie":
						removeDie(e.data.id)
						break;
          case "stopSimulation":
            stopLoop = true
						
            break;
          case "resumeSimulation":
						if(e.data.newStartPoint){
							setStartPosition()
						}
            stopLoop = false
						last = Date.now()
						accumulator = 0
						loop()
            break;
					case "stepSimulation":
						diceBufferView = new Float32Array(e.data.diceBuffer)
						loop()
						break;
          default:
            console.error("action not found in physics worker from worldOffscreen worker:", e.data.action)
        }
      }
      break
    default:
      console.error("action not found in physics worker:", e.data.action)
  }
}


const computeGravity = (gravity = defaultOptions.gravity, mass = defaultOptions.mass) => {
	// make gravity a little bit stronger for heavy objects, so they seem heavier
	return gravity === 0 ? 0 : gravity + mass / 3
}

const computeMass = (mass = defaultOptions.mass) => {
	// high values in mass are pretty ineffective, but whole intigers make better config values, so we shave down the value
	// also prevents mass from ever being zero
	return 1 + mass / 3
}

const computeSpin = (spin = defaultOptions.spinForce, spinScale = 40) => {
	// scale down the actual spin value from a nice intiger in config to a fractional value
	return spin/spinScale
}

const computeThrowForce = (throwForce = defaultOptions.throwForce, mass = defaultOptions.mass, scale = defaultOptions.scale) => {
	return throwForce / 2 / mass * (1 + scale / 6)
}

const computeStartingHeight = (height = defaultOptions.startingHeight) => {
	// ensure minimum startingHeight of 1
	return height < 1 ? 1 : height
}



// always start from the raw options, so values are never computed twice
const computeConfig = (options) => {
	rawConfig = {...rawConfig, ...options}
	const mass = computeMass(rawConfig.mass)
	config = {
		...rawConfig,
		mass,
		gravity: computeGravity(rawConfig.gravity, rawConfig.mass),
		spinForce: computeSpin(rawConfig.spinForce),
		throwForce: computeThrowForce(rawConfig.throwForce, mass, rawConfig.scale),
		startingHeight: computeStartingHeight(rawConfig.startingHeight),
	}
}

// returns true if the size has changed. A hidden canvas has no size, the last known one is kept then
const setDimensions = (newWidth, newHeight) => {
	if(!(newWidth > 0 && newHeight > 0) || (newWidth === width && newHeight === height)) {
		return false
	}
	width = newWidth
	height = newHeight
	aspect = width / height
	return true
}

const loadAmmo = async () => {
	const url = `${config.origin + config.assetPath}ammo/ammo.wasm.wasm`
	const response = await fetch(url)
	if(!response.ok) {
		throw new Error(`Unable to load the physics engine: '${url}'. Request rejected with status ${response.status}: ${response.statusText}`)
	}
	const wasmBinary = await response.arrayBuffer()
	// Ammo never settles its promise when the file is broken, it only calls onAbort
	return new Promise((resolve, reject) => {
		const loading = new AmmoJS({
			wasmBinary,
			onAbort: (reason) => reject(new Error(`Unable to start the physics engine from '${url}': ${reason}`))
		})
		loading.then(resolve, reject)
	})
}

// runs when the worker loads to set up the Ammo physics world and load our colliders
// loaded colliders will be cached and added to the world in a later post message
const init = async (data) => {
	setDimensions(data.width, data.height)
	aspect = width / height
	computeConfig(data.options)

	Ammo = await loadAmmo()

	tmpBtTrans = new Ammo.btTransform()
	sharedVector3 = new Ammo.btVector3(0, 0, 0)
	zeroVector = new Ammo.btVector3(0, 0, 0)

	setStartPosition()
	
	physicsWorld = setupPhysicsWorld()

	addBoxToWorld(config.size, config.startingHeight + 10)
}

const updateConfig = (options) => {
	computeConfig(options)

	addBoxToWorld(config.size, config.startingHeight + 10)
	physicsWorld.setGravity(setVector3(0, -9.81 * config.gravity, 0))
	Object.values(colliders).forEach((collider) => {
		collider.convexHull.setLocalScaling(setVector3(collider.scaling[0] * config.scale, collider.scaling[1] * config.scale, collider.scaling[2] * config.scale))
	})
}

// options object with colliders and meshName are required
const loadModels = async ({colliders: modelData, meshName}) => {

	let has_d100 = false
	let has_d10 = false

	// turn our model data into convex hull items for the physics world
	modelData.forEach((model,i) => {
		const key = meshName + '_' + model.name
		colliders[key] = model
		colliders[key].convexHull = createConvexHull(model)
		colliders[key].faceNormals = model.indices
			? computeFaceNormals(model.positions, model.indices, model.scaling)
			: null
		if (!has_d10) {
			has_d10 = model.id === "d10_collider"
		}
		if (!has_d100) {
			has_d100 = model.id === "d100_collider"
		}
	})
	if (!has_d100 && has_d10) {
		colliders[`${meshName}_d100_collider`] = colliders[`${meshName}_d10_collider`]
	}
}

const setVector3 = (x,y,z) => {
	sharedVector3.setValue(x,y,z)
	return sharedVector3
}

const setStartPosition = () => {
	let size = config.size
	// let envelopeSize = size * .6 / 2
	let edgeOffset = .5
	let xMin = size * aspect / 2 - edgeOffset
	let xMax = size * aspect / -2 + edgeOffset
	let yMin = size / 2 - edgeOffset
	let yMax = size / -2 + edgeOffset
	// let xEnvelope = lerp(envelopeSize * aspect - edgeOffset * aspect, -envelopeSize * aspect + edgeOffset * aspect, Math.random())
	let xEnvelope = lerp(xMin, xMax, Math.random())
	let yEnvelope = lerp(yMin, yMax, Math.random())
	let tossFromTop = Math.round(Math.random())
	let tossFromLeft = Math.round(Math.random())
	let tossX = Math.round(Math.random())
	// console.log(`throw coming from`, tossX ? tossFromTop ? "top" : "bottom" : tossFromLeft ? "left" : "right")

	// forces = {
	// 	xMinForce: tossX ? -config.throwForce * aspect : tossFromLeft ? config.throwForce * aspect * .3 : -config.throwForce * aspect * .3,
	// 	xMaxForce: tossX ? config.throwForce * aspect : tossFromLeft ? config.throwForce * aspect * 1 : -config.throwForce * aspect * 1,
	// 	zMinForce: tossX ? tossFromTop ? config.throwForce * .3 : -config.throwForce * .3 : -config.throwForce,
	// 	zMaxForce: tossX ? tossFromTop ? config.throwForce * 1 : -config.throwForce * 1 : config.throwForce,
	// }

	startPosition = [
		// tossing on x axis then z should be locked to top or bottom
		// not tossing on x axis then x should be locked to the left or right
		tossX ? xEnvelope : tossFromLeft ? xMax : xMin,
		config.startingHeight,
		tossX ? tossFromTop ? yMax : yMin : yEnvelope
	]

}

const createConvexHull = (mesh) => {
	const convexMesh = new Ammo.btConvexHullShape()

	let count = mesh.positions.length

	for (let i = 0; i < count; i+=3) {
		let v = setVector3(mesh.positions[i], mesh.positions[i+1], mesh.positions[i+2])
		convexMesh.addPoint(v, true)
	}
	
	convexMesh.setLocalScaling(setVector3(mesh.scaling[0] * config.scale, mesh.scaling[1] * config.scale, mesh.scaling[2] * config.scale))

	return convexMesh
}

const createRigidBody = (collisionShape, params) => {
	// apply params
	const {
		mass = .1,
		collisionFlags = 0,
		// pos = { x: 0, y: 0, z: 0 },
		// quat = { x: 0, y: 0, z: 0, w: 1 }
		pos = [0,0,0],
		// quat = [0,0,0,-1],
		quat = [
			lerp(-1.5, 1.5, Math.random()),
			lerp(-1.5, 1.5, Math.random()),
			lerp(-1.5, 1.5, Math.random()),
			-1
		],
		scale = [1,1,1],
		friction = config.friction,
		restitution = config.restitution
	} = params

	// apply position and rotation
	const transform = new Ammo.btTransform()
	// console.log(`collisionShape scaling `, collisionShape.getLocalScaling().x(),collisionShape.getLocalScaling().y(),collisionShape.getLocalScaling().z())
	transform.setIdentity()
	transform.setOrigin(setVector3(pos[0], pos[1], pos[2]))
	const rotation = new Ammo.btQuaternion(quat[0], quat[1], quat[2], quat[3])
	transform.setRotation(rotation)
	// collisionShape.setLocalScaling(new Ammo.btVector3(1.1, -1.1, 1.1))
	// transform.ScalingToRef()
	// set the scale of the collider
	// collisionShape.setLocalScaling(new Ammo.btVector3(scale[0],scale[1],scale[2]))

	// create the rigid body
	const motionState = new Ammo.btDefaultMotionState(transform)
	const localInertia = setVector3(0, 0, 0)
	if (mass > 0) collisionShape.calculateLocalInertia(mass, localInertia)
	const rbInfo = new Ammo.btRigidBodyConstructionInfo(
		mass,
		motionState,
		collisionShape,
		localInertia
	)
	const rigidBody = new Ammo.btRigidBody(rbInfo)
	rigidBody.motionState = motionState
	// the body has copied everything it needs from these
	Ammo.destroy(rbInfo)
	Ammo.destroy(rotation)
	Ammo.destroy(transform)
	
	// rigid body properties
	if (mass > 0) rigidBody.setActivationState(4) // Disable deactivation
	rigidBody.setCollisionFlags(collisionFlags)
	rigidBody.setFriction(friction)
	rigidBody.setRestitution(restitution)
	rigidBody.setDamping(config.linearDamping, config.angularDamping)

	// ad rigid body to physics world
	// physicsWorld.addRigidBody(rigidBody)

	return rigidBody

}
// Ammo objects live in the WASM heap and are never garbage collected
const destroyBody = (body) => {
	physicsWorld.removeRigidBody(body)
	Ammo.destroy(body)
	Ammo.destroy(body.motionState)
	// collider shapes are shared between dice and stay cached, only the box owns its shapes
	if(body.ownShape) {
		Ammo.destroy(body.ownShape)
	}
}

const createBoxPart = (id, position, halfExtents) => {
	const transform = new Ammo.btTransform()
	transform.setIdentity()
	transform.setOrigin(setVector3(...position))
	// Note: the info below receives the half extents as local inertia, because both share one vector.
	// It affects how dice bounce off the box, so it is kept as is to preserve the feel of the roll.
	const shape = new Ammo.btBoxShape(setVector3(...halfExtents))
	const motionState = new Ammo.btDefaultMotionState(transform)
	const info = new Ammo.btRigidBodyConstructionInfo(0, motionState, shape, sharedVector3)
	const body = new Ammo.btRigidBody(info)
	Ammo.destroy(info)
	Ammo.destroy(transform)
	body.id = id
	body.motionState = motionState
	body.ownShape = shape
	body.setFriction(config.friction)
	body.setRestitution(config.restitution)
	physicsWorld.addRigidBody(body)
	return body
}

let boxParts = []
const addBoxToWorld = (size, height) => {
	removeBoxFromWorld()
	const halfWidth = size * aspect
	boxParts = [
		createBoxPart('box_bottom', [0, -.5, 0], [halfWidth, 1, size]),
		createBoxPart('box_top', [0, height - .5, 0], [halfWidth, 1, size]),
		createBoxPart('box_wall_north', [0, 0, (size/-2) - .5], [halfWidth, height, 1]),
		createBoxPart('box_wall_south', [0, 0, (size/2) + .5], [halfWidth, height, 1]),
		createBoxPart('box_wall_east', [(halfWidth / -2) - .5, 0, 0], [1, height, size]),
		createBoxPart('box_wall_west', [(halfWidth / 2) + .5, 0, 0], [1, height, size]),
	]
}

const removeBoxFromWorld = () => {
	boxParts.forEach(destroyBody)
	boxParts = []
}

const addDie = (options) => {
	const { sides, id, meshName, scale} = options
	const dieType = Number.isInteger(sides) ? `d${sides}` : sides
	let cType = `${dieType}_collider`
	const comboKey = `${meshName}_${cType}`
	if(!colliders[comboKey]) {
		throw new Error(`No collider loaded for '${comboKey}'`)
	}
	const colliderMass = colliders[comboKey].physicsMass || .1
	const mass = colliderMass * config.mass * config.scale // feature? mass should go up with scale, but it throws off the throwForce and spinForce scaling
	// TODO: incorporate colliders physicsFriction and physicsRestitution settings
	// clone the collider
	const newDie = createRigidBody(colliders[comboKey].convexHull, {
		mass,
		scaling: colliders[comboKey].scaling,
		pos: startPosition,
		// quat: colliders[cType].rotationQuaternion,
	})
	newDie.id = id
	newDie.timeout = config.settleTimeout
	newDie.mass = mass
	newDie.faceNormals = colliders[comboKey].faceNormals
	newDie.nudges = 0
	const ms = newDie.getMotionState()
	if (ms) {
		ms.getWorldTransform(tmpBtTrans)
		const p = tmpBtTrans.getOrigin()
		const q = tmpBtTrans.getRotation()
		newDie.currPose = [p.x(), p.y(), p.z(), q.x(), q.y(), q.z(), q.w()]
		newDie.prevPose = [...newDie.currPose]
	} else {
		newDie.currPose = [startPosition[0], startPosition[1], startPosition[2], 0, 0, 0, 1]
		newDie.prevPose = [...newDie.currPose]
	}
	physicsWorld.addRigidBody(newDie)
	bodies.push(newDie)

	return newDie
	// console.log(`added collider for `, type)
	// rollDie(newDie)
}

const rollDie = (die, throwVector) => {
	if (throwVector && Number.isFinite(throwVector.x) && Number.isFinite(throwVector.z)) {
		const speed = config.throwForce * 4.5
		const jitterX = lerp(-1.5, 1.5, Math.random())
		const jitterZ = lerp(-1.5, 1.5, Math.random())
		die.setLinearVelocity(setVector3(
			throwVector.x * speed + jitterX,
			lerp(-startPosition[1], -startPosition[1] * 1.6, Math.random()),
			throwVector.z * speed + jitterZ,
		))
	} else {
		// lerp picks a random number between two values
		die.setLinearVelocity(setVector3(
			lerp(-startPosition[0] * .5, -startPosition[0] * config.throwForce, Math.random()),
			lerp(-startPosition[1], -startPosition[1] * 2, Math.random()), // limit the y force to 2
			lerp(-startPosition[2] * .5, -startPosition[2] * config.throwForce, Math.random()),
		))
	}

	const flippy = Math.random() > .5 ? 1 : -1 // random positive or negative number
	const spinny = lerp(config.spinForce * .5, config.spinForce, Math.random())
	const force = new Ammo.btVector3(
		spinny * flippy,
		spinny * -flippy, // flip the flippy to avoid gimble lock
		spinny * flippy
	)

	// attempting to create an envelope for the force influence based on scale and mass
	// linear scale was no good - this creates a nice power curve
	const scale = Math.abs(config.scale - 1) + config.scale * config.scale * (die.mass/config.mass) * .75

	// console.log('scale', scale)
	
	die.applyImpulse(force, setVector3(scale, scale, scale))
	Ammo.destroy(force)
}

const removeDie = (id) => {
	const keep = (die) => {
		if(die.id !== id) return true
		destroyBody(die)
		return false
	}
	bodies = bodies.filter(keep)
	sleepingBodies = sleepingBodies.filter(keep)
}

const wakeSettledBodies = () => {
	if (!physicsWorld || sleepingBodies.length === 0) return
	const inertia = new Ammo.btVector3(0, 0, 0)
	while (sleepingBodies.length > 0) {
		const rb = sleepingBodies.pop()
		rb.fidget = true
		rb.asleep = false
		rb.timeout = config.settleTimeout
		physicsWorld.removeRigidBody(rb)
		const shape = rb.getCollisionShape()
		if (shape) {
			shape.calculateLocalInertia(rb.mass, inertia)
		}
		rb.setMassProps(rb.mass, inertia)
		rb.updateInertiaTensor()
		rb.setCollisionFlags(rb.getCollisionFlags() & ~1) // clear CF_STATIC_OBJECT
		rb.forceActivationState(1) // ACTIVE_TAG
		rb.activate(true)
		physicsWorld.addRigidBody(rb)
		readBodyPose(rb, rb.currPose)
		for (let k = 0; k < 7; k++) rb.prevPose[k] = rb.currPose[k]
		bodies.push(rb)
	}
	Ammo.destroy(inertia)
	if (stopLoop && diceBufferView?.byteLength) {
		stopLoop = false
		last = Date.now()
		accumulator = 0
		loop()
	}
}

const clearDice = () => {
	if(diceBufferView?.byteLength){
		diceBufferView.fill(0)
	}
	stopLoop = true
	accumulator = 0
	// clear all bodies
	bodies.forEach(destroyBody)
	sleepingBodies.forEach(destroyBody)
	// clear cache arrays
	bodies = []
	sleepingBodies = []
}


const setupPhysicsWorld = () => {
	const collisionConfiguration = new Ammo.btDefaultCollisionConfiguration()
	const broadphase = new Ammo.btDbvtBroadphase()
	const solver = new Ammo.btSequentialImpulseConstraintSolver()
	const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration)
	const World = new Ammo.btDiscreteDynamicsWorld(
		dispatcher,
		broadphase,
		solver,
		collisionConfiguration
	)
	World.setGravity(setVector3(0, -9.81 * config.gravity, 0))

	return World
}

const readBodyPose = (rb, target) => {
	const ms = rb.getMotionState()
	if (!ms) return
	ms.getWorldTransform(tmpBtTrans)
	const p = tmpBtTrans.getOrigin()
	const q = tmpBtTrans.getRotation()
	target[0] = p.x()
	target[1] = p.y()
	target[2] = p.z()
	target[3] = q.x()
	target[4] = q.y()
	target[5] = q.z()
	target[6] = q.w()
}

const nudgeDie = (rb) => {
	const dir = (rb.nudges % 2 === 0 ? 1 : -1)
	rb.setLinearVelocity(setVector3(dir * 0.6, 1.5, -dir * 0.6))
	rb.setAngularVelocity(setVector3(dir * 3.5, 0.5, -dir * 3.5))
	rb.nudges++
	rb.timeout = Math.max(rb.timeout, NUDGE_TIMEOUT_MS)
}

const stepFixed = (newlySlept) => {
	for (let i = 0; i < bodies.length; i++) {
		const rb = bodies[i]
		for (let k = 0; k < 7; k++) rb.prevPose[k] = rb.currPose[k]
	}

	// maxSubSteps = 0 steps Bullet by exactly FIXED_TIME_STEP with no internal interpolation drift
	physicsWorld.stepSimulation(FIXED_TIME_STEP, 0)

	// Detect collisions
    const numManifolds = physicsWorld.getDispatcher().getNumManifolds();
    for (let i = 0; i < numManifolds; i++) {
        const contactManifold = physicsWorld.getDispatcher().getManifoldByIndexInternal(i);
        const body0 = Ammo.castObject(contactManifold.getBody0(), Ammo.btRigidBody);
        const body1 = Ammo.castObject(contactManifold.getBody1(), Ammo.btRigidBody);

        const rb0Id = body0.id;
        const rb1Id = body1.id;

        let totalForce = 0;

        // Calculate collision force
        const numContacts = contactManifold.getNumContacts();
        for (let j = 0; j < numContacts; j++) {
            const contactPoint = contactManifold.getContactPoint(j);

            // Check if the contact point indicates collision (penetration depth)
            if (contactPoint.getDistance() < 0) {
                // Relative velocity of the two bodies at the contact point
                const normal = contactPoint.get_m_normalWorldOnB();

                const velocity0 = body0.getLinearVelocity();
                const velocity1 = body1.getLinearVelocity();

                // Calculate the force (F = m * a) based on velocity and collision normal
                const collisionForce =
                    normal.x() * (velocity0.x() - velocity1.x()) +
                    normal.y() * (velocity0.y() - velocity1.y()) +
                    normal.z() * (velocity0.z() - velocity1.z());
                totalForce += Math.abs(collisionForce);  // Add to total collision force
							}
						}
						
        if (totalForce > 0.8) {
            // Send the collision data to the main thread
            self.postMessage({
                action: "collision",
                body0Id: rb0Id,
                body1Id: rb1Id,
                force: totalForce
            });
        }
    }

	// looping backwards since bodies are removed as they are put to sleep
	for (let i = bodies.length - 1; i >= 0; i--) {
		const rb = bodies[i]
		readBodyPose(rb, rb.currPose)
		const speed = rb.getLinearVelocity().length()
		const tilt = rb.getAngularVelocity().length()

		if(speed < .01 && tilt < .005 || rb.timeout < 0) {
			const isFlat = !rb.faceNormals || maxFaceAlignmentDown(
				rb.faceNormals,
				rb.currPose[3],
				rb.currPose[4],
				rb.currPose[5],
				rb.currPose[6],
			) >= FLAT_COS_THRESHOLD

			if (!isFlat && rb.nudges < MAX_NUDGES) {
				nudgeDie(rb)
				continue
			}

			rb.asleep = true
			rb.setMassProps(0, zeroVector)
			rb.forceActivationState(3)
			// zero out anything left
			rb.setLinearVelocity(zeroVector)
			rb.setAngularVelocity(zeroVector)
			sleepingBodies.push(bodies.splice(i,1)[0])
			newlySlept.push(rb)
			continue
		}
		rb.timeout -= FIXED_STEP_MS
	}
}

const update = (delta) => {
	const clampedMs = Math.min(Math.max(delta, 0), MAX_FRAME_MS)
	accumulator += clampedMs / 1000

	const newlySlept = []
	let steps = 0
	while (accumulator >= FIXED_TIME_STEP && steps < MAX_SUB_STEPS) {
		stepFixed(newlySlept)
		accumulator -= FIXED_TIME_STEP
		steps++
	}
	// If we hit MAX_SUB_STEPS on an extremely slow frame, drop excess time instead of spiraling
	if (steps === MAX_SUB_STEPS && accumulator > FIXED_TIME_STEP) {
		accumulator = 0
	}

	const alpha = accumulator / FIXED_TIME_STEP
	// Normal newly slept dice emit final pose + -1 sleep marker; fidget dice emit final pose only
	// so the main thread never re-reads or overwrites the official roll result.
	let sleepEntries = 0
	let hasFidgetSleep = false
	for (let i = 0; i < newlySlept.length; i++) {
		sleepEntries += newlySlept[i].fidget ? 1 : 2
		if (newlySlept[i].fidget) hasFidgetSleep = true
	}
	diceBufferView[0] = bodies.length + sleepEntries

	let slot = 0
	for (let i = 0; i < bodies.length; i++) {
		const rb = bodies[i]
		const j = slot * 8 + 1
		diceBufferView[j] = rb.id
		interpolatePose(rb.prevPose, rb.currPose, alpha, diceBufferView, j + 1)
		slot++
	}

	for (let i = 0; i < newlySlept.length; i++) {
		const rb = newlySlept[i]
		let j = slot * 8 + 1
		diceBufferView[j] = rb.id
		for (let k = 0; k < 7; k++) diceBufferView[j + 1 + k] = rb.currPose[k]
		slot++

		if (!rb.fidget) {
			j = slot * 8 + 1
			diceBufferView[j] = rb.id
			diceBufferView[j + 1] = -1
			slot++
		}
	}

	if (hasFidgetSleep && bodies.length === 0) {
		stopLoop = true
	}
}

let last = new Date().getTime()
const loop = () => {
	let now = new Date().getTime()
	const delta = now - last
	last = now

	if(!stopLoop && diceBufferView.byteLength) {
		// console.time("physics")
		update(delta)
		// console.timeEnd("physics")
			worldWorkerPort.postMessage({
				action: 'updates',
				diceBuffer: diceBufferView.buffer
			}, [diceBufferView.buffer])
	}
}
