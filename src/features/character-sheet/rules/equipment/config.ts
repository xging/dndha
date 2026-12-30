import { DND_5E_2024_EQUIPMENT } from './dnd5e2024'
import { EQUIPMENT_CHECK_IDS, type EquipmentCheckId, type EquipmentRuleset } from './types'

export type EquipmentRulesMode = 'standard' | 'homebrew' | 'free'

/** Serializable settings. Today the character stores them; later a campaign can supply them. */
export type EquipmentRulesConfig = {
  mode: EquipmentRulesMode
  rulesetId: string
  /** Kept while another mode is active, so switching back restores the table's choices. */
  homebrew: {
    disabledChecks: EquipmentCheckId[]
    /** Null follows the edition. */
    attunementLimit: number | null
    /** `RuleViolation.key` values. */
    mutedWarnings: string[]
  }
}

export const DEFAULT_EQUIPMENT_RULES: EquipmentRulesConfig = {
  mode: 'standard',
  rulesetId: DND_5E_2024_EQUIPMENT.id,
  homebrew: { disabledChecks: [], attunementLimit: null, mutedWarnings: [] },
}

/** Add an edition or a custom rule set here; equipment code needs no changes. */
export const EQUIPMENT_RULESETS: readonly EquipmentRuleset[] = [DND_5E_2024_EQUIPMENT]

export type ResolvedEquipmentRules = {
  mode: EquipmentRulesMode
  ruleset: EquipmentRuleset
  enabledChecks: readonly EquipmentCheckId[]
  /** Null means no limit is tracked (Free mode). */
  attunementLimit: number | null
  mutedWarnings: readonly string[]
}

export const resolveEquipmentRules = (
  config: EquipmentRulesConfig = DEFAULT_EQUIPMENT_RULES,
  rulesets: readonly EquipmentRuleset[] = EQUIPMENT_RULESETS,
): ResolvedEquipmentRules => {
  const ruleset = rulesets.find((entry) => entry.id === config.rulesetId) ?? rulesets[0]
  const available = EQUIPMENT_CHECK_IDS.filter((checkId) => ruleset.checks[checkId])
  if (config.mode === 'free') {
    return { mode: 'free', ruleset, enabledChecks: [], attunementLimit: null, mutedWarnings: [] }
  }
  if (config.mode === 'homebrew') {
    const { disabledChecks, attunementLimit, mutedWarnings } = config.homebrew
    return {
      mode: 'homebrew',
      ruleset,
      enabledChecks: available.filter((checkId) => !disabledChecks.includes(checkId)),
      attunementLimit: attunementLimit ?? ruleset.attunementLimit,
      mutedWarnings,
    }
  }
  return {
    mode: 'standard',
    ruleset,
    enabledChecks: available,
    attunementLimit: ruleset.attunementLimit,
    mutedWarnings: [],
  }
}
