import { type AbilityId, type CharacterRecord } from '../domain/character'
import { compactHasFeatChoice, grantCompactFeatures } from '../domain/compactProgression'
import { getSubclass } from '../compendium/compactLibrary'
import { getFeat } from '../compendium/feats'
import { hpGainForLevel } from './engine'

export const isAbilityImprovementLevel = (classId: string, level: number) => {
  return compactHasFeatChoice(classId, level)
}

export const levelUpCharacter = (current: CharacterRecord, {
  hitDie, maximumHp, abilityCap, levelUpChoice, levelUpAsiA, levelUpAsiB, levelUpFeatId, levelUpSpellId, levelUpSubclassId,
}: {
  hitDie: number
  maximumHp: boolean
  abilityCap: number
  levelUpChoice: 'asi' | 'feat'
  levelUpAsiA: AbilityId
  levelUpAsiB: AbilityId
  levelUpFeatId: string
  levelUpSpellId: string
  levelUpSubclassId?: string
}): CharacterRecord => {
  const nextLevel = current.level + 1
  const automatic = current.automationMode !== 'manual'
  const nextAbilities = { ...current.abilities }
  let featFeature: CharacterRecord['features'][number] | null = null

  if (automatic && current.autoLevelAbilities !== false && isAbilityImprovementLevel(current.classId, nextLevel) && levelUpChoice === 'asi') {
    nextAbilities[levelUpAsiA] = Math.min(abilityCap, nextAbilities[levelUpAsiA] + 1)
    nextAbilities[levelUpAsiB] = Math.min(abilityCap, nextAbilities[levelUpAsiB] + 1)
  }

  if (isAbilityImprovementLevel(current.classId, nextLevel) && levelUpChoice === 'feat') {
    if (current.features.some((feature) => feature.id === levelUpFeatId))
      throw new Error(`Feat is already on the character: ${levelUpFeatId}`)
    const feat = getFeat(levelUpFeatId)
    if (feat) {
      featFeature = {
        id: feat.id,
        source: 'feat',
        name: feat.name,
        description: feat.description,
        usesRemaining: null,
        maxUses: null,
        recharge: null,
      }
    } else throw new Error(`Unknown feat: ${levelUpFeatId}`)
  }

  const hpGain = !automatic || current.autoLevelHp === false ? 0 :
    hpGainForLevel({
      hitDie,
      conScore: current.abilityOverrides.con ?? nextAbilities.con,
      roll: maximumHp ? hitDie : undefined,
    })
  const calculatedMaxHp = (current.calculatedMaxHp ?? current.maxHp) + hpGain
  const nextMaxHp = current.maxHpOverride ?? calculatedMaxHp
  const subclassId = current.subclassId ?? (levelUpSubclassId || null)
  if (subclassId) {
    const subclass = getSubclass(subclassId)
    if (!subclass || subclass.classId !== current.classId || subclass.selectionLevel > nextLevel) {
      throw new Error(`Invalid subclass ${subclassId} for ${current.classId}`)
    }
  }

  const next: CharacterRecord = {
    ...current,
    level: nextLevel,
    abilities: nextAbilities,
    subclassId,
    maxHp: nextMaxHp,
    ...(current.maxHpOverride !== undefined && { calculatedMaxHp }),
    currentHp: Math.min(nextMaxHp, current.currentHp + (current.maxHpOverride === undefined ? hpGain : 0)),
    hitDiceUsed: Math.min(nextLevel, current.hitDiceUsed),
    features: featFeature ? [...current.features, featFeature] : current.features,
    spells:
      levelUpSpellId &&
      !current.spells.some((spell) => spell.spellId === levelUpSpellId)
        ? [...current.spells, { spellId: levelUpSpellId, prepared: true }]
        : current.spells,
  }
  return automatic ? grantCompactFeatures(next, current.level, !current.subclassId && Boolean(subclassId)) : next
}
