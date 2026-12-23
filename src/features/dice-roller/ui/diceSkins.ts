import type { DiceThemeName } from '../engine/diceEngineTypes'

// Record keys force a label for every theme the engine accepts.
const DICE_THEME_LABELS: Partial<Record<DiceThemeName, string>> = {
  // default: 'Classic',
  // rust: 'Rust',
  // gemstone: 'Gemstone',
  // diceOfRolling: 'Dice of Rolling',
  hellforged: 'Hellforged',
  iceforged: 'Iceforged',
  'color-pop': 'Color Pop',
  'ink-dice': 'Ink Dice',
}

export const DICE_THEME_OPTIONS: ReadonlyArray<{ id: DiceThemeName; label: string }> = (
  Object.keys(DICE_THEME_LABELS) as DiceThemeName[]
).flatMap((id) => {
  const label = DICE_THEME_LABELS[id]
  return label ? [{ id, label }] : []
})

export const TABLE_FIELDS = ['plain', 'felt', 'wood', 'lava', 'dragon-lair', 'wilderness'] as const
export type TableField = (typeof TABLE_FIELDS)[number]

export const TABLE_FIELD_OPTIONS: ReadonlyArray<{ id: TableField; label: string }> = [
  { id: 'plain', label: 'Plain' },
  { id: 'felt', label: 'Felt' },
  { id: 'wood', label: 'Wood' },
  { id: 'lava', label: 'Lava' },
  { id: 'dragon-lair', label: "Dragon's Lair" },
  { id: 'wilderness', label: 'Wilderness' },
]

export const DEFAULT_DICE_THEME: DiceThemeName = 'default'
export const DEFAULT_TABLE_FIELD: TableField = 'plain'
