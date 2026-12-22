import type { ThemeConfigData } from './types'

export type RendererDie = Record<string, any>

export interface DiceRendererCallbacks {
	onRollResult?: (result: { rollId: string | number; value: number }) => void
	onRollError?: (error: { rollId: string | number; message: string }) => void
	onRollComplete?: () => void
	onDieRemoved?: (rollId: string | number) => void
}

/**
 * The render side of the engine, as the facade sees it. Implemented by the onscreen world
 * (Babylon on this thread), the offscreen worker world, and the no-WebGL fallback world.
 * Physics comes in over the `connect` port, results go out through the callbacks above.
 */
export interface DiceRenderer extends DiceRendererCallbacks {
	initialized: Promise<unknown> | unknown
	connect(port: MessagePort): void
	loadTheme(themeConfig: ThemeConfigData): Promise<unknown> | unknown
	updateConfig(options: Record<string, unknown>): void
	resize(options: { width: number; height: number }): void
	clear(): void
	add(die: RendererDie): void
	addNonDie(die: RendererDie): void
	remove(data: { id: string | number; rollId: string | number }): void
	dispose?: () => void
}
