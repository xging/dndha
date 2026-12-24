import type {
  CompanionCategory,
  CompanionCharacter,
  CompanionFrequency,
  CompanionId,
} from '../types/companion'
import bimCharacter from '../data/characters/bim.json'
import bomCharacter from '../data/characters/bom.json'

export const COMPANION_CHARACTERS: Record<CompanionId, CompanionCharacter> = {
  bim: bimCharacter as CompanionCharacter,
  bom: bomCharacter as CompanionCharacter,
}

export type CategoryRule = {
  probability: number
  priority: 'normal' | 'critical'
  // Probability of picking Bim; Bom gets 1 - bimChance.
  bimChance: number
}

export const CATEGORY_RULES: Record<CompanionCategory, CategoryRule> = {
  critical_success: { probability: 1, priority: 'critical', bimChance: 0.72 },
  critical_failure: { probability: 1, priority: 'critical', bimChance: 0.28 },
  win_streak: { probability: 0.65, priority: 'normal', bimChance: 0.7 },
  fail_streak: { probability: 0.65, priority: 'normal', bimChance: 0.28 },
  big_pool: { probability: 0.4, priority: 'normal', bimChance: 0.55 },
  high_roll: { probability: 0.25, priority: 'normal', bimChance: 0.7 },
  low_roll: { probability: 0.22, priority: 'normal', bimChance: 0.3 },
  normal_roll: { probability: 0.08, priority: 'normal', bimChance: 0.5 },
}

export const FREQUENCY_CONFIG: Record<
  CompanionFrequency,
  {
    multiplier: number
    importantOnly: boolean
    // After this many silent rolls the next one is commented for sure (cooldown still applies).
    maxSilentRolls: number
    label: string
  }
> = {
  off: { multiplier: 0, importantOnly: false, maxSilentRolls: Infinity, label: 'Off' },
  important: { multiplier: 1, importantOnly: true, maxSilentRolls: Infinity, label: 'Important only' },
  rare: { multiplier: 0.5, importantOnly: false, maxSilentRolls: 8, label: 'Rare' },
  balanced: { multiplier: 1, importantOnly: false, maxSilentRolls: 4, label: 'Balanced' },
  frequent: { multiplier: 1.75, importantOnly: false, maxSilentRolls: 2, label: 'Frequent' },
}

export const NORMAL_COOLDOWN_MS = 12_000
export const CRITICAL_COOLDOWN_MS = 4_000
export const STREAK_THRESHOLD = 3
export const BIG_POOL_THRESHOLD = 5
export const RECENT_HISTORY_LIMIT = 12
