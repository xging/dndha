import type { ResolvedCampaignRules } from '../../domain/campaignRules'
import { ABILITY_IDS, type AbilityId, type AbilityScores } from '../../domain/character'

export const pointBuyCost = (score: number, rules: ResolvedCampaignRules): number => {
  return rules.pointBuy.costs[score] ?? Infinity
}

export const totalPointBuySpent = (
  abilities: AbilityScores,
  rules: ResolvedCampaignRules,
): number => {
  return ABILITY_IDS.reduce((sum, id) => sum + pointBuyCost(abilities[id], rules), 0)
}

/** Assigns a standard array to abilities in the classic priority order (STR, DEX, CON, WIS, INT, CHA). */
export const standardArrayAbilities = (standardArray: readonly number[]): AbilityScores => {
  const sorted = [...standardArray].sort((a, b) => b - a)
  return {
    str: sorted[0] ?? 15,
    dex: sorted[1] ?? 14,
    con: sorted[2] ?? 13,
    wis: sorted[3] ?? 12,
    int: sorted[4] ?? 10,
    cha: sorted[5] ?? 8,
  }
}

export const emptyAbilities = (score: number): AbilityScores => {
  return { str: score, dex: score, con: score, int: score, wis: score, cha: score }
}

export const formatSigned = (value: number): string => {
  return value >= 0 ? `+${value}` : `${value}`
}

export const ABILITY_LABELS: Record<AbilityId, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
}
