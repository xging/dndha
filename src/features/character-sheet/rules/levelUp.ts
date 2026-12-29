import { ABILITY_IDS, type AbilityId, type CharacterRecord } from '../domain/character'
import { getFeat } from '../compendium/feats'
import { hpGainForLevel } from './engine'

export function isAbilityImprovementLevel(level: number) {
  return [4, 8, 12, 16, 19].includes(level)
}

export function levelUpCharacter(current: CharacterRecord, {
  hitDie, maximumHp, abilityCap, levelUpChoice, levelUpAsiA, levelUpAsiB, levelUpFeatId, levelUpSpellId,
}: {
  hitDie: number
  maximumHp: boolean
  abilityCap: number
  levelUpChoice: 'asi' | 'feat'
  levelUpAsiA: AbilityId
  levelUpAsiB: AbilityId
  levelUpFeatId: string
  levelUpSpellId: string
}): CharacterRecord {
  const nextLevel = current.level + 1
  const nextAbilities = { ...current.abilities }
  let featFeature: CharacterRecord['features'][number] | null = null
  let toughBonus = 0

  if (current.autoLevelAbilities !== false && isAbilityImprovementLevel(nextLevel) && levelUpChoice === 'asi') {
    nextAbilities[levelUpAsiA] = Math.min(abilityCap, nextAbilities[levelUpAsiA] + 1)
    nextAbilities[levelUpAsiB] = Math.min(abilityCap, nextAbilities[levelUpAsiB] + 1)
  }

  if (isAbilityImprovementLevel(nextLevel) && levelUpChoice === 'feat') {
    const feat = getFeat(levelUpFeatId)
    if (feat) {
      featFeature = {
        id: `feat-${feat.id}`,
        source: 'feat',
        name: feat.name,
        description: feat.description,
        usesRemaining: null,
        maxUses: null,
        recharge: null,
      }
      if (feat.id === 'tough') toughBonus = 2
      if (current.autoLevelAbilities !== false && feat.id === 'keen-mind') {
        nextAbilities.int = Math.min(abilityCap, nextAbilities.int + 1)
      }
    }
  }

  const hpGain = current.autoLevelHp === false ? 0 :
    hpGainForLevel({
      hitDie,
      conScore: current.abilityOverrides.con ?? nextAbilities.con,
      roll: maximumHp ? hitDie : undefined,
    }) + toughBonus
  const nextMaxHp = current.maxHp + hpGain
  const abilityOverrides = { ...current.abilityOverrides }
  for (const ability of ABILITY_IDS) {
    if (nextAbilities[ability] !== current.abilities[ability] && abilityOverrides[ability] === current.abilities[ability]) {
      delete abilityOverrides[ability]
    }
  }

  return {
    ...current,
    level: nextLevel,
    abilities: nextAbilities,
    abilityOverrides,
    maxHp: nextMaxHp,
    currentHp: Math.min(nextMaxHp, current.currentHp + hpGain),
    hitDiceUsed: Math.min(nextLevel, current.hitDiceUsed),
    features:
      featFeature && !current.features.some((feature) => feature.id === featFeature?.id)
        ? [...current.features, featFeature]
        : current.features,
    spells:
      levelUpSpellId &&
      !current.spells.some((spell) => spell.spellId === levelUpSpellId)
        ? [...current.spells, { spellId: levelUpSpellId, prepared: true }]
        : current.spells,
  }
}
