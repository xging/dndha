declare module '@3d-dice/dice-box' {
  export type DiceBoxOptions = {
    container?: string
    assetPath: string
    theme?: string
    offscreen?: boolean
    scale?: number
    throwForce?: number
    startingHeight?: number
  }

  export default class DiceBox {
    constructor(options: DiceBoxOptions)
  }
}
