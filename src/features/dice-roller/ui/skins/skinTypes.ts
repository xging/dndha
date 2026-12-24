import type { RollGrade } from '../../domain/rollGrade'

// Every UI skin is one of these ids. Adding a skin means: add the id here,
// add a config file next to this one, and register it in ./index.ts (the
// runtime UI_SKIN_IDS list is derived from the registered configs there).
export type UiSkin = 'skin-1' | 'skin-2' | 'skin-3' | 'skin-4' | 'skin-5' | 'skin-6'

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
export type ThemeTokens = {
  bg: string
  surface: string
  surfaceElevated: string
  surfaceHover: string
  surfaceActive: string
  toggleBg: string
  text: string
  muted: string
  accent: string
  accentStrong: string
  accentSoft: string
  accentText: string
  line: string
  lineStrong: string
  rollBg: string
  rollHoverBg: string
  rollText: string
  rollBorder: string
  rollShadow: string
  dockBg: string
  dockBlur: string
  tileBg: string
  shadowLift: string
  panelShadow: string
  revealBg: string
  totalColor: string
  totalWeight: string
  totalShadow: string
  error: string
  font: string
  radiusSm: string
  radiusMd: string
  radiusLg: string
}

export type UiSkinConfig = {
  id: UiSkin
  label: string
  labels: DiceRollerLabels
  tokens: ThemeTokens
}
