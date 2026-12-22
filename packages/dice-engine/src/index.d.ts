export type DiceBoxConfig = {
  container?: string
  assetPath?: string
  theme?: string
  themeColor?: string
  offscreen?: boolean
  scale?: number
  throwForce?: number
  startingHeight?: number
  gravity?: number
  mass?: number
  friction?: number
  restitution?: number
  angularDamping?: number
  linearDamping?: number
  spinForce?: number
  settleTimeout?: number
  enableShadows?: boolean
  lightIntensity?: number
  [key: string]: unknown
}

export type DiceBoxDieResult = {
  sides: number
  value: number
  [key: string]: unknown
}

export type DiceThrowVector = {
  x: number
  z: number
}

export type DiceRollOptions = {
  theme?: string
  themeColor?: string
  newStartPoint?: boolean
  throwVector?: DiceThrowVector
}

export default class DiceBox {
  onRollComplete?: (results: unknown) => void
  onDieComplete?: (die: DiceBoxDieResult) => void
  onCollision?: (body0Id: unknown, body1Id: unknown, force: number) => void
  constructor(config?: DiceBoxConfig)
  init(): Promise<void>
  roll(notation: unknown, options?: DiceRollOptions): Promise<DiceBoxDieResult[]>
  clear(): void
  updateConfig(config: Partial<DiceBoxConfig>): Promise<void>
  setGravity(x: number, y: number, z: number): this
  /** Fits the world to the current canvas size. */
  resizeWorld(): void
  /** Frees the workers, the WebGL context and the canvas. Pending rolls are rejected with RollCancelledError. */
  dispose(): void
}

export class RollCancelledError extends Error {}
