import type { DiceType } from '../../domain/dice'

// Every UI skin is one of these ids. Adding a skin means: add the id here,
// add a config file next to this one, and register it in ./index.ts.
export const UI_SKIN_IDS = ['twitch', 'fantasy'] as const
export type UiSkin = (typeof UI_SKIN_IDS)[number]

// Visible and accessible text. Every skin must provide all of it.
export type DiceRollerLabels = {
  summaryEmpty: string
  roll: string
  rolling: string
  clear: string
  resultLabel: string
  history: string
  historyEmpty: string
  historyClear: string
  skins: string
  addDie: (dice: string) => string
  removeDie: (dice: string) => string
  quantity: (dice: string) => string
}

// Picture slots. An art skin must provide every slot; the stylesheet only knows the names.
export const SKIN_ART_SLOTS = [
  'arena',
  'wood',
  'formulaBar',
  'btnRoll',
  'btnGear',
  'btnHistory',
  'btnTrash',
  'btnMinus',
  'wreath',
  'swords',
] as const
export type SkinArtSlot = (typeof SKIN_ART_SLOTS)[number]

// Colour slots. Every art skin must provide every key.
export const SKIN_PALETTE_KEYS = [
  'dark', // deepest background, base for the dice dock
  'surface', // panels and dock tint
  'arenaBase', // colour behind the table picture
  'optionBg', // unpressed option buttons in panels
  'line', // borders and inset frames
  'text', // main text
  'muted', // secondary text, empty states
  'accent', // headings, pressed borders
  'icon', // toolbar glyphs
  'highlight', // selected die label
  'rollText', // text on the roll button
  'red', // pressed option, top of gradient
  'redDeep', // bottom of gradient
  'shadow', // text shadow on the roll button and total
  'chip', // quantity tag background
  'chipText', // quantity tag text
  'ink', // text drawn on the result wreath
  'total', // result number
  'disabled', // disabled controls
] as const
export type SkinPaletteKey = (typeof SKIN_PALETTE_KEYS)[number]
export type SkinPalette = Record<SkinPaletteKey, string>

export type SkinDiceArt = Record<DiceType, { idle: string; lit: string }>

type SkinBase = {
  id: UiSkin
  label: string
  labels: DiceRollerLabels
}

// Plain controls: text buttons and the standard SVG dice icons.
export type TextSkinConfig = SkinBase & {
  chrome: 'text'
}

// Picture controls: sprite buttons, die art, wreath, formula bar and table picture.
export type ArtSkinConfig = SkinBase & {
  chrome: 'art'
  font: string
  palette: SkinPalette
  art: Record<SkinArtSlot, string>
  dice: SkinDiceArt
}

export type UiSkinConfig = TextSkinConfig | ArtSkinConfig
