import type { TextSkinConfig } from './skinTypes'

// Default skin: plain text controls, English labels.
export const twitchSkin: TextSkinConfig = {
  id: 'twitch',
  label: 'Twitch',
  chrome: 'text',
  labels: {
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
  },
}
