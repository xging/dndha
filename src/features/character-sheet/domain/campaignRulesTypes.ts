import type { BackgroundDefinition } from '../compendium/backgrounds'
import type { ClassDefinition } from '../compendium/classes'
import type { SpeciesDefinition } from '../compendium/species'

export type CampaignAbilityMethod = 'standard-array' | 'point-buy' | 'manual'

export type HpPerLevelMode = 'average' | 'maximum'

export type CampaignPointBuyRule = {
  budget?: number
  min?: number
  max?: number
  costs?: Record<string, number>
}

export type CampaignSpeciesContent = {
  disable?: string[]
  add?: SpeciesDefinition[]
}

export type CampaignClassOverride = {
  hitDie?: number
}

export type CampaignRulesPack = {
  formatVersion: 1
  id: string
  name: string
  version: number
  description?: string
  base: 'dnd-5e-2024'
  creation?: {
    startingLevel?: number
    abilityMethods?: CampaignAbilityMethod[]
    standardArray?: number[]
    pointBuy?: CampaignPointBuyRule
    manual?: { min?: number; max?: number }
    startingGold?: number
  }
  progression?: {
    maxLevel?: number
    abilityCap?: number
    hpPerLevel?: HpPerLevelMode
  }
  content?: {
    species?: CampaignSpeciesContent
    classes?: {
      disable?: string[]
      override?: Record<string, CampaignClassOverride>
    }
    backgrounds?: { disable?: string[] }
  }
}

export type ResolvedCampaignRules = {
  pack: CampaignRulesPack
  startingLevel: number
  maxLevel: number
  abilityCap: number
  hpPerLevel: HpPerLevelMode
  abilityMethods: CampaignAbilityMethod[]
  standardArray: number[]
  pointBuy: {
    budget: number
    min: number
    max: number
    costs: Record<number, number>
  }
  manual: { min: number; max: number }
  startingGold: number
  species: SpeciesDefinition[]
  classes: ClassDefinition[]
  backgrounds: BackgroundDefinition[]
  disabledSpeciesIds: string[]
  disabledClassIds: string[]
  disabledBackgroundIds: string[]
}

export const DEFAULT_STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8]

export const DEFAULT_POINT_BUY_COSTS: Readonly<Record<number, number>> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
}
