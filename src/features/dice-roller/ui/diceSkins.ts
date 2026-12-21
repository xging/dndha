import type { DiceThemeName } from '../engine/diceEngineTypes'

// Record keys force a label for every theme the engine accepts.
const DICE_THEME_LABELS: Record<DiceThemeName, string> = {
  default: 'Classic',
  rust: 'Rust',
  gemstone: 'Gemstone',
  diceOfRolling: 'Dice of Rolling',
  TestSkin: 'TestSkin',
  TestSkin2: 'TestSkin2',
}

export const DICE_THEME_OPTIONS: ReadonlyArray<{ id: DiceThemeName; label: string }> = (
  Object.keys(DICE_THEME_LABELS) as DiceThemeName[]
).map((id) => ({ id, label: DICE_THEME_LABELS[id] }))

export const TABLE_FIELDS = ['plain', 'felt', 'wood'] as const
export type TableField = (typeof TABLE_FIELDS)[number]

export const TABLE_FIELD_OPTIONS: ReadonlyArray<{ id: TableField; label: string }> = [
  { id: 'plain', label: 'Plain' },
  { id: 'felt', label: 'Felt' },
  { id: 'wood', label: 'Wood' },
]

export const DEFAULT_DICE_THEME: DiceThemeName = 'default'
export const DEFAULT_TABLE_FIELD: TableField = 'plain'
