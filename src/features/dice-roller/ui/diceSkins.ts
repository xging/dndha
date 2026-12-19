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

export const UI_SKINS = ['twitch', 'fantasy'] as const
export type UiSkin = (typeof UI_SKINS)[number]

export const UI_SKIN_OPTIONS: ReadonlyArray<{ id: UiSkin; label: string }> = [
  { id: 'twitch', label: 'Twitch' },
  { id: 'fantasy', label: 'Fantasy' },
]

export const DEFAULT_UI_SKIN: UiSkin = 'twitch'

export type DiceRollerLabels = {
  summaryEmpty: string
  roll: string
  rolling: string
  clear: string
  resultLabel: string
  addDie: (dice: string) => string
  removeDie: (dice: string) => string
  quantity: (dice: string) => string
}

// Twitch keeps its English controls; Fantasy uses Russian visible text and matching accessible names.
export const DICE_ROLLER_LABELS: Record<UiSkin, DiceRollerLabels> = {
  twitch: {
    summaryEmpty: 'Выберите кубики',
    roll: 'Roll Dice',
    rolling: 'Rolling…',
    clear: 'Clear Selection',
    resultLabel: 'Total result',
    addDie: (dice) => `Add ${dice}`,
    removeDie: (dice) => `Remove ${dice}`,
    quantity: (dice) => `${dice} quantity`,
  },
  fantasy: {
    summaryEmpty: 'Выберите кубики',
    roll: 'Бросить кубы',
    rolling: 'Бросаем…',
    clear: 'Очистить',
    resultLabel: 'Результат',
    addDie: (dice) => `Добавить ${dice}`,
    removeDie: (dice) => `Убрать ${dice}`,
    quantity: (dice) => `Количество ${dice}`,
  },
}
