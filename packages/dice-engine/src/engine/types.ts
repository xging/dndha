/** Roll notation as it is passed to the engine: text like `2d6+3` or an object like `{ qty: 2, sides: 6 }`. */
export interface RollNotationObject {
	qty?: number
	sides?: number | string
	modifier?: number
	data?: string
	theme?: string
	themeColor?: string
	groupId?: string | number
	rollId?: string | number
	id?: string | number
	[key: string]: any
}

export type DiceNotationInput = string | RollNotationObject

/** Notation after parsing: quantity and modifier are always present. Extra fields of the input are kept. */
export interface ParsedRollNotation extends RollNotationObject {
	qty: number
	sides: number | string
	modifier: number
	rolls?: Record<string, unknown>
	value?: number
}

/** A theme config loaded from its `theme.config.json`, extended with the paths resolved for it. */
export interface ThemeConfigData {
	diceAvailable: string[]
	meshFile?: string
	meshName?: string
	meshFilePath?: string
	basePath?: string
	theme?: string
	systemName?: string
	extends?: string
	diceExtended?: Record<string, string>
	material?: { type?: string; [key: string]: unknown }
	d4FaceDown?: boolean
	[key: string]: any
}

/** The part of the engine config that theme loading needs. Read fresh for every load. */
export interface DiceEngineConfigLike {
	origin?: string
	assetPath?: string
	externalThemes?: Record<string, string>
	theme?: string
	[key: string]: any
}

/** Messages the facade sends to the physics worker. */
export type FacadeToPhysicsMessage =
	| { action: 'init'; width: number; height: number; options: Record<string, unknown> }
	| { action: 'resize'; width: number; height: number }
	| { action: 'updateConfig'; options: Record<string, unknown> }
	| { action: 'setGravity'; x: number; y: number; z: number }
	| { action: 'clearDice' }
	| { action: 'removeDie'; id: string | number }
	| { action: 'connect' }

/** Messages the physics worker sends back to the facade. */
export type PhysicsToFacadeMessage =
	| { action: 'init-complete' }
	| { action: 'init-error'; message: string }
	| { action: 'collision'; body0Id: unknown; body1Id: unknown; force: number }

/** The part of a Web Worker that the physics client uses. */
export interface PhysicsWorkerLike {
	postMessage(message: unknown, transfer?: unknown[]): void
	terminate(): void
	onmessage: ((event: { data: PhysicsToFacadeMessage }) => void) | null
	onerror: ((event: { message?: string }) => void) | null
}

export interface PhysicsWorldCallbacks {
	onCollision?: (body0Id: unknown, body1Id: unknown, force: number) => void
	onError?: (error: Error) => void
}
