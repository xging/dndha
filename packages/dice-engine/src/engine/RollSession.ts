/** A roll or removal that was stopped on purpose: the dice were cleared, or the engine was disposed. */
export class RollCancelledError extends Error {
	constructor(message: string) {
		super(message)
		this.name = 'RollCancelledError'
	}
}

export interface RollCollectionOptions {
	id: number
	notation?: unknown
	theme?: string
	themeColor?: string
	newStartPoint?: boolean
	rolls?: any[]
	[key: string]: any
}

/**
 * One roll (or one removal) from start to finish. The promise resolves with the dice
 * when every die came to rest, and rejects when the roll fails or is cancelled.
 */
export class RollCollection {
	// assigned from the options object below
	id!: number
	rolls: any[]
	completedRolls = 0
	promise: Promise<any[]>
	resolve!: (results: any[]) => void
	reject!: (error: unknown) => void
	[key: string]: any

	constructor(options: RollCollectionOptions) {
		Object.assign(this, options)
		this.rolls = options.rolls || []
		this.completedRolls = 0
		this.promise = new Promise<any[]>((resolve, reject) => {
			this.resolve = resolve
			this.reject = reject
		})
		// rolls can be used with callbacks only: do not report a cancelled roll as an unhandled rejection then
		this.promise.catch((error: unknown) => {
			if (!(error instanceof RollCancelledError)) console.error(error)
		})
	}
}

export const rejectRollCollections = (collections: Record<string, RollCollection>, error: Error): void => {
	Object.values(collections).forEach((collection) => collection.reject(error))
}
