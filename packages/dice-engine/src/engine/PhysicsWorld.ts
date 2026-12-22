import type { PhysicsWorkerLike, PhysicsWorldCallbacks } from './types'

/**
 * The facade's client for the physics worker: it owns the init handshake and sends
 * the typed messages. The simulation itself (Ammo) runs on the other side of the worker.
 */
export class PhysicsWorld {
	readonly ready: Promise<void>
	readonly #worker: PhysicsWorkerLike
	readonly #resolveReady: () => void
	readonly #rejectReady: (error: unknown) => void
	#terminated = false

	constructor(worker: PhysicsWorkerLike, callbacks: PhysicsWorldCallbacks = {}) {
		this.#worker = worker
		let resolveReady!: () => void
		let rejectReady!: (error: unknown) => void
		this.ready = new Promise<void>((resolve, reject) => {
			resolveReady = resolve
			rejectReady = reject
		})
		this.#resolveReady = resolveReady
		this.#rejectReady = rejectReady
		// the error is handled by whoever awaits `ready`, which may not be waiting yet
		this.ready.catch(() => {})

		worker.onerror = (e) => {
			const error = new Error(`Dice physics failed: ${e.message || 'unknown worker error'}`)
			this.#rejectReady(error)
			callbacks.onError?.(error)
		}
		worker.onmessage = (e) => {
			switch (e.data.action) {
				case 'init-complete':
					this.#resolveReady() // fulfill promise so other things can run
					break
				case 'init-error':
					this.#rejectReady(new Error(e.data.message))
					break
				case 'collision': // Handle collision events from the worker
					callbacks.onCollision?.(e.data.body0Id, e.data.body1Id, e.data.force)
					break
			}
		}
	}

	init(payload: { width: number; height: number; options: Record<string, unknown> }): void {
		this.#worker.postMessage({
			action: 'init',
			width: payload.width,
			height: payload.height,
			options: payload.options,
		})
	}

	resize(width: number, height: number): void {
		this.#worker.postMessage({ action: 'resize', width, height })
	}

	updateConfig(options: Record<string, unknown>): void {
		this.#worker.postMessage({ action: 'updateConfig', options })
	}

	setGravity(x: number, y: number, z: number): void {
		this.#worker.postMessage({ action: 'setGravity', x, y, z })
	}

	clearDice(): void {
		this.#worker.postMessage({ action: 'clearDice' })
	}

	removeDie(id: string | number): void {
		this.#worker.postMessage({ action: 'removeDie', id })
	}

	/** Hands one end of a message channel to the physics worker, the other end belongs to the render world. */
	connect(port: MessagePort): void {
		this.#worker.postMessage({ action: 'connect' }, [port])
	}

	/** Rejects the init promise, for when the engine is disposed while the worker is still starting. */
	fail(error: Error): void {
		this.#rejectReady(error)
	}

	terminate(): void {
		if (this.#terminated) return
		this.#terminated = true
		this.#worker.terminate()
	}
}
