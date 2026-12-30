import { getClassProgression, getFeature, getSubclass } from '../compendium/compactLibrary'
import type { CharacterRecord } from './character'

export type AvailableFeature = {
  id: string
  level: number
  source: 'class' | 'subclass'
}

export const compactSpellcasting = (classId: string, level: number) => {
  const entry = getClassProgression(classId)?.levels.find((row) => row.level === level)
  if (!entry || !('spellcastingProgression' in entry)) return undefined
  const casting = entry.spellcastingProgression
  if ('pactMagic' in casting) {
    return {
      slots: [casting.pactMagic.slotCount],
      pactSlotLevel: casting.pactMagic.slotLevel,
      cantrips: casting.cantrips,
      preparedSpells: casting.preparedSpells,
    }
  }
  const slots = casting.spellSlotsByLevel as Record<string, number>
  return {
    slots: Array.from({ length: 9 }, (_, index) => slots[String(index + 1)] ?? 0),
    pactSlotLevel: undefined,
    cantrips: casting.cantrips,
    preparedSpells: casting.preparedSpells,
  }
}

export const pactMagicSlots = (character: CharacterRecord) => {
  if (character.ruleset !== 'dnd-5e-2024') return undefined
  const casting = compactSpellcasting(character.classId, character.level)
  if (!casting?.pactSlotLevel) return undefined
  const state = character.pactMagic
  return {
    level: state?.slotLevelOverride ?? casting.pactSlotLevel,
    capacity: state?.capacityOverride ?? casting.slots[0],
    spent: state?.spent ?? (!character.spellSlotCapacity ? character.spellSlotOverrides?.['0'] ?? 0 : 0),
  }
}

export const updatePactMagic = (
  character: CharacterRecord,
  change: (state: NonNullable<CharacterRecord['pactMagic']>) => NonNullable<CharacterRecord['pactMagic']>,
): CharacterRecord => {
  const slots = pactMagicSlots(character)
  if (!slots) throw new Error(`Pact Magic is unavailable for ${character.classId} at level ${character.level}`)
  const legacy = !character.pactMagic && !character.spellSlotCapacity
  const overrides = legacy && character.spellSlotOverrides ? { ...character.spellSlotOverrides } : undefined
  if (overrides) delete overrides['0']
  return {
    ...character,
    ...(overrides && { spellSlotOverrides: Object.keys(overrides).length ? overrides : null }),
    pactMagic: change(character.pactMagic ?? { spent: slots.spent }),
  }
}

export const compactHasFeatChoice = (classId: string, level: number): boolean => {
  const row = getClassProgression(classId)?.levels.find((entry) => entry.level === level)
  return row?.levelUpChoices.some((choice) => choice.kind === 'feat_selection') ?? false
}

export const compactFeatCategory = (classId: string, level: number): string | undefined => {
  const row = getClassProgression(classId)?.levels.find((entry) => entry.level === level)
  const choice = row?.levelUpChoices.find((entry) => entry.kind === 'feat_selection')
  return choice && 'recommendedCategory' in choice && typeof choice.recommendedCategory === 'string'
    ? choice.recommendedCategory : undefined
}

export const compactAllowsOtherFeats = (classId: string, level: number): boolean => {
  const row = getClassProgression(classId)?.levels.find((entry) => entry.level === level)
  const choice = row?.levelUpChoices.find((entry) => entry.kind === 'feat_selection')
  return Boolean(choice && 'allowOtherEligibleFeats' in choice && choice.allowOtherEligibleFeats === true)
}

export const availableCompactFeatures = (classId: string, level: number, subclassId?: string | null): AvailableFeature[] => {
  const progression = getClassProgression(classId)
  if (!progression) throw new Error(`Unknown class progression: ${classId}`)
  if (!Number.isInteger(level) || !progression.levels.some((entry) => entry.level === level)) {
    throw new Error(`Invalid level ${level} for ${classId}`)
  }

  const subclass = subclassId ? getSubclass(subclassId) : undefined
  if (subclassId && (!subclass || subclass.classId !== classId || level < subclass.selectionLevel)) {
    throw new Error(`Invalid subclass ${subclassId} for ${classId} at level ${level}`)
  }

  const features = new Map<string, AvailableFeature>()
  const add = (id: string, unlockLevel: number, source: AvailableFeature['source']) => {
    if (!getFeature(id)) throw new Error(`Unresolved feature ${id} for ${classId}`)
    if (!features.has(id)) features.set(id, { id, level: unlockLevel, source })
  }
  for (const entry of progression.levels) {
    if (entry.level <= level) for (const id of entry.classFeatureRefs) add(id, entry.level, 'class')
  }
  for (const entry of subclass?.progression ?? []) {
    if (entry.level <= level) for (const feature of entry.features) add(feature.id, entry.level, 'subclass')
  }
  return [...features.values()]
}

export const grantCompactFeatures = (character: CharacterRecord, afterLevel = 0, includeEarlierSubclass = false): CharacterRecord => {
  const features = [...character.features]
  for (const available of availableCompactFeatures(character.classId, character.level, character.subclassId)) {
    if (available.level <= afterLevel && !(includeEarlierSubclass && available.source === 'subclass')) continue
    if (features.some((entry) => entry.id === available.id)) continue
    const definition = getFeature(available.id)
    if (!definition) throw new Error(`Unknown feature: ${available.id}`)
    const description = definition.description
    features.push({
      id: available.id, source: available.source, name: definition.name.ru,
      description: typeof description === 'string' ? description : description?.ru ?? '',
      maxUses: null, usesRemaining: null, recharge: null,
    })
  }
  return { ...character, features }
};
