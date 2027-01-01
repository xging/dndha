import type { RollGrade } from '../../domain/rollGrade'

// UI skins are registered application themes.
export type UiSkin = string

// Visible and accessible text. Every skin must provide all of it.
export type DiceRollerLabels = {
  summaryEmpty: string
  roll: string
  rolling: string
  clear: string
  resultLabel: string
  // null keeps resultLabel for grades that need no name of their own.
  grades: Record<RollGrade, string | null>
  history: string
  historyEmpty: string
  historyClear: string
  historyClearTitle: string
  historyClearDescription: string
  historyClearCancel: string
  historyClearConfirm: string
  skins: string
  dismissResult: string
  addDie: (dice: string) => string
  removeDie: (dice: string) => string
  quantity: (dice: string) => string
}

// Design tokens for CSS-driven themes (no external image assets).
// Mapped to --dice-<kebab-case> CSS custom properties on the dice roller root.
export type { ThemeTokens } from '../../../../shared/theme/theme.types'
import type { ThemeTokens } from '../../../../shared/theme/theme.types'

export type UiSkinConfig = {
  id: UiSkin
  label: string
  colorScheme: 'dark' | 'light'
  labels: DiceRollerLabels
  tokens: ThemeTokens
}
