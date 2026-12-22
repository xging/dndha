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

export default class DiceBox {
  onRollComplete?: (results: unknown) => void
  onDieComplete?: (die: DiceBoxDieResult) => void
  constructor(config?: DiceBoxConfig)
  init(): Promise<void>
  roll(notation: unknown): Promise<DiceBoxDieResult[]>
  clear(): void
  updateConfig(config: Partial<DiceBoxConfig>): Promise<void>
  resizeWorld?(): void
}
