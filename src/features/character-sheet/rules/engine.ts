import {
  cloneCharacterRecord,
  type AbilityId,
  type AbilityScores,
  type CharacterRecord,
} from '../domain/character'
import { pactMagicSlots, updatePactMagic } from '../domain/compactProgression'

export const abilityModifier = (score: number): number => {
  return Math.floor((score - 10) / 2)
}

export const freeAbilityModifier = (score: number | null, override?: number): number | undefined => {
  if (override !== undefined) return override
  if (score === null || !Number.isInteger(score) || score < 1 || score > 30) return undefined
  return abilityModifier(score)
}

export const proficiencyBonus = (level: number): number => {
  const clamped = Math.min(20, Math.max(1, Math.floor(level) || 1))
  return 2 + Math.floor((clamped - 1) / 4)
}

export type EffectiveAbilityScores = AbilityScores

export const effectiveAbilities = (record: CharacterRecord): EffectiveAbilityScores => {
  return {
    str: record.abilityOverrides.str ?? record.abilities.str,
    dex: record.abilityOverrides.dex ?? record.abilities.dex,
    con: record.abilityOverrides.con ?? record.abilities.con,
    int: record.abilityOverrides.int ?? record.abilities.int,
    wis: record.abilityOverrides.wis ?? record.abilities.wis,
    cha: record.abilityOverrides.cha ?? record.abilities.cha,
  }
}

export const savingThrowBonus = (input: {
  score: number
  proficient: boolean
  level: number
  miscBonus?: number
}): number => {
  return (
    abilityModifier(input.score) +
    (input.proficient ? proficiencyBonus(input.level) : 0) +
    (input.miscBonus ?? 0)
  )
}

export const skillBonus = (input: {
  score: number
  proficiency: 'none' | 'proficient' | 'expertise'
  level: number
  customBonus?: number
}): number => {
  const pb = proficiencyBonus(input.level)
  const proficiencyPart =
    input.proficiency === 'expertise' ? pb * 2 : input.proficiency === 'proficient' ? pb : 0
  return abilityModifier(input.score) + proficiencyPart + (input.customBonus ?? 0)
}

export const initiativeBonus = (input: { dexScore: number; miscBonus?: number }): number => {
  return abilityModifier(input.dexScore) + (input.miscBonus ?? 0)
}

export type ArmorSpec = {
  base: number
  // null = no cap on Dexterity bonus.
  maxDexBonus: number | null
}

export const armorClass = (input: {
  dexScore: number
  armor?: ArmorSpec | null
  shieldBonus?: number
  miscBonus?: number
}): number => {
  const dexMod = abilityModifier(input.dexScore)
  const base = input.armor
    ? input.armor.base + (input.armor.maxDexBonus === null ? dexMod : Math.min(dexMod, input.armor.maxDexBonus))
    : 10 + dexMod
  return base + (input.shieldBonus ?? 0) + (input.miscBonus ?? 0)
}

export const averageHitDie = (hitDie: number): number => {
  return Math.floor(hitDie / 2) + 1
}

export const maxHpForLevel = (input: {
  hitDie: number
  conScore: number
  level: number
  /** HP gained per level above 1 when a fixed/rolled value was chosen; defaults to average. */
  perLevelGains?: Record<number, number>
}): number => {
  const level = Math.min(20, Math.max(1, Math.floor(input.level) || 1))
  const conMod = abilityModifier(input.conScore)
  let total = Math.max(1, input.hitDie + conMod)
  for (let currentLevel = 2; currentLevel <= level; currentLevel += 1) {
    const gain = input.perLevelGains?.[currentLevel] ?? averageHitDie(input.hitDie) + conMod
    total += Math.max(1, gain)
  }
  return total
}

export const hpGainForLevel = (input: { hitDie: number; conScore: number; roll?: number }): number => {
  const rolled = input.roll ?? averageHitDie(input.hitDie)
  return Math.max(1, rolled + abilityModifier(input.conScore))
}

export const spellSaveDc = (input: { castingAbilityScore: number; level: number }): number => {
  return 8 + abilityModifier(input.castingAbilityScore) + proficiencyBonus(input.level)
}

export const spellAttackBonus = (input: { castingAbilityScore: number; level: number }): number => {
  return abilityModifier(input.castingAbilityScore) + proficiencyBonus(input.level)
}

export type SpellcastingProgression = 'none' | 'full' | 'half' | 'third' | 'pact'

const FULL_CASTER_SLOTS: readonly (readonly number[])[] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
]

const PACT_SLOTS: readonly (readonly number[])[] = [
  [1],
  [2],
  [2],
  [2],
  [2],
  [2],
  [2],
  [2],
  [2],
  [2],
  [3],
  [3],
  [3],
  [3],
  [3],
  [3],
  [4],
  [4],
  [4],
  [4],
]

/** Returns available spell slots indexed by spell level (index 0 = 1st-level slots). */
export const spellSlotsForLevel = (
  level: number,
  progression: SpellcastingProgression,
): number[] => {
  const clamped = Math.min(20, Math.max(1, Math.floor(level) || 1))
  if (progression === 'none') return []
  if (progression === 'pact') {
    const slotLevel = clamped === 1 ? 1 : clamped <= 2 ? 1 : 2
    // Warlock slots always have the table's slot level; exposure uses a uniform list for tests/UI.
    void slotLevel
    return [...PACT_SLOTS[clamped - 1]]
  }
  let effectiveLevel = clamped
  if (progression === 'half') effectiveLevel = Math.ceil(clamped / 2)
  if (progression === 'third') {
    if (clamped < 3) return []
    effectiveLevel = Math.ceil(clamped / 3)
  }
  return [...FULL_CASTER_SLOTS[effectiveLevel - 1]]
}

export const pactSlotLevel = (level: number): number => {
  const clamped = Math.min(20, Math.max(1, Math.floor(level) || 1))
  if (clamped >= 9) return 5
  if (clamped >= 7) return 4
  if (clamped >= 5) return 3
  if (clamped >= 3) return 2
  return 1
}

export type HpState = {
  currentHp: number
  maxHp: number
  tempHp: number
}

export const applyDamage = (hp: HpState, damage: number): HpState => {
  const amount = Math.max(0, Math.floor(damage) || 0)
  const absorbed = Math.min(hp.tempHp, amount)
  return {
    currentHp: Math.max(0, hp.currentHp - (amount - absorbed)),
    maxHp: hp.maxHp,
    tempHp: hp.tempHp - absorbed,
  }
}

export const applyHealing = (hp: HpState, healing: number): HpState => {
  const amount = Math.max(0, Math.floor(healing) || 0)
  return {
    currentHp: Math.min(hp.maxHp, hp.currentHp + amount),
    maxHp: hp.maxHp,
    tempHp: hp.tempHp,
  }
}

const restoreFeatureUses = (record: CharacterRecord, recharge: 'short' | 'long'): void => {
  for (const feature of record.features) {
    if (feature.recharge === recharge && feature.maxUses !== null) {
      feature.usesRemaining = feature.maxUses
    }
  }
}

export const applyLongRest = (record: CharacterRecord): CharacterRecord => {
  let next = cloneCharacterRecord(record)
  next.currentHp = next.maxHp
  next.tempHp = 0
  // D&D 5e 2024: Long Rest regains all spent Hit Dice.
  next.hitDiceUsed = 0
  next.deathSavesSuccesses = 0
  next.deathSavesFailures = 0
  next.spells = next.spells.map((spell) => ({ ...spell }))
  if (pactMagicSlots(next)) next = updatePactMagic(next, (state) => ({ ...state, spent: 0 }))
  next.spellSlotOverrides = null
  restoreFeatureUses(next, 'short')
  restoreFeatureUses(next, 'long')
  next.updatedAt = Date.now()
  return next
}

export const applyShortRest = (
  record: CharacterRecord,
  input: { hitDiceToSpend: number; healingAmount: number },
): CharacterRecord => {
  let next = cloneCharacterRecord(record)
  const available = Math.max(0, next.level - next.hitDiceUsed)
  const spent = Math.min(available, Math.max(0, Math.floor(input.hitDiceToSpend) || 0))
  next.hitDiceUsed += spent
  const healed = applyHealing(
    { currentHp: next.currentHp, maxHp: next.maxHp, tempHp: next.tempHp },
    spent > 0 ? input.healingAmount : 0,
  )
  next.currentHp = healed.currentHp
  if (next.automationMode === 'automatic' && pactMagicSlots(next))
    next = updatePactMagic(next, (state) => ({ ...state, spent: 0 }))
  restoreFeatureUses(next, 'short')
  next.updatedAt = Date.now()
  return next
}

export const XP_THRESHOLDS_2024: readonly number[] = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000,
  165000, 195000, 225000, 265000, 305000, 355000,
]

export const levelForExperience = (experience: number): number => {
  let level = 1
  for (let index = 0; index < XP_THRESHOLDS_2024.length; index += 1) {
    if (experience >= XP_THRESHOLDS_2024[index]) level = index + 1
  }
  return Math.min(20, level)
}

export type { AbilityId }
