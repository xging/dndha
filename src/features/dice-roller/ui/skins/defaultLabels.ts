import type { DiceRollerLabels } from './skinTypes'

export const ENGLISH_LABELS: DiceRollerLabels = {
  summaryEmpty: 'Choose dice',
  roll: 'Roll Dice',
  rolling: 'Rolling…',
  clear: 'Clear Selection',
  resultLabel: 'Total result',
  grades: {
    'crit-fail': 'Critical fail',
    low: 'Low roll',
    normal: null,
    high: 'High roll',
    'crit-success': 'Critical success',
  },
  history: 'History',
  historyEmpty: 'No rolls yet',
  historyClear: 'Clear history',
  historyClearTitle: 'Clear roll history?',
  historyClearDescription: 'This permanently deletes all saved roll results.',
  historyClearCancel: 'Cancel',
  historyClearConfirm: 'Clear history',
  skins: 'Settings',
  dismissResult: 'Dismiss result',
  addDie: (dice) => `Add ${dice}`,
  removeDie: (dice) => `Remove ${dice}`,
  quantity: (dice) => `${dice} quantity`,
}
