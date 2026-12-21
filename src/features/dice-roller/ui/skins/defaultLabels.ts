import type { DiceRollerLabels } from './skinTypes'

export const ENGLISH_LABELS: DiceRollerLabels = {
  summaryEmpty: 'Выберите кубики',
  roll: 'Roll Dice',
  rolling: 'Rolling…',
  clear: 'Clear Selection',
  resultLabel: 'Total result',
  history: 'History',
  historyEmpty: 'No rolls yet',
  historyClear: 'Clear History',
  skins: 'Skins',
  addDie: (dice) => `Add ${dice}`,
  removeDie: (dice) => `Remove ${dice}`,
  quantity: (dice) => `${dice} quantity`,
}
