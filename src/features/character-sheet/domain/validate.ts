import { ABILITY_IDS, type CharacterRecord } from './character'
import { characterResources, hasConfiguredHp, isAbilityAssigned } from './characterProfile'

export type CharacterValidationError =
  | 'name-required'
  | 'level-out-of-range'
  | 'ability-out-of-range'
  | 'hp-out-of-range'
  | 'negative-value'
  | 'duplicate-inventory-slot'
  | 'inventory-over-capacity'
  | 'invalid-quantity'
  | 'duplicate-skill'
  | 'duplicate-spell'
  | 'invalid-free-data'
  | 'invalid-setup'
  | 'invalid-element'

export type CharacterValidationLimits = {
  maxLevel?: number
}

export const validateCharacterRecord = (
  record: CharacterRecord,
  limits?: CharacterValidationLimits,
): CharacterValidationError[] => {
  const errors = new Set<CharacterValidationError>()
  const isFree = record.ruleset === 'free'
  const maxLevel = limits?.maxLevel ?? 20

  if (!record.name.trim()) errors.add('name-required')
  if (!Number.isSafeInteger(record.level) || record.level < 1 || (!isFree && record.level > maxLevel)) {
    errors.add('level-out-of-range')
  }

  for (const ability of ABILITY_IDS) {
    const value = record.abilities[ability]
    const override = record.abilityOverrides[ability]
    if (isAbilityAssigned(record, ability) &&
      (isFree ? !Number.isSafeInteger(value) : !Number.isFinite(value) || value < 1 || value > 30)) {
      errors.add('ability-out-of-range')
    }
    if (!isFree && override !== undefined && (!Number.isFinite(override) || override < 1 || override > 30)) {
      errors.add('ability-out-of-range')
    }
  }

  if (
    !Number.isFinite(record.maxHp) ||
    (isFree || !hasConfiguredHp(record) ? record.maxHp < 0 : record.maxHp <= 0) ||
    !Number.isFinite(record.currentHp) ||
    record.currentHp < 0 ||
    record.currentHp > record.maxHp ||
    !Number.isFinite(record.tempHp) ||
    record.tempHp < 0 ||
    (record.maxHpOverride !== undefined &&
      (!Number.isSafeInteger(record.maxHpOverride) || record.maxHpOverride !== record.maxHp ||
       !Number.isSafeInteger(record.calculatedMaxHp) || (record.calculatedMaxHp ?? 0) <= 0)) ||
    (record.maxHpOverride === undefined && record.calculatedMaxHp !== undefined) ||
    (isFree && ![record.maxHp, record.currentHp, record.tempHp].every(Number.isSafeInteger))
  ) {
    errors.add('hp-out-of-range')
  }

  const counters = [
    record.experience,
    record.hitDiceUsed,
    record.deathSavesSuccesses,
    record.deathSavesFailures,
    record.currency.cp,
    record.currency.sp,
    record.currency.ep,
    record.currency.gp,
    record.currency.pp,
  ]
  if (counters.some((value) => !Number.isFinite(value) || value < 0)) {
    errors.add('negative-value')
  }
  if (record.deathSavesSuccesses > 3 || record.deathSavesFailures > 3) {
    errors.add('negative-value')
  }
  if (record.hitDiceUsed > record.level) errors.add('negative-value')

  const seenSlots = new Set<number>()
  for (const item of record.inventory) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) errors.add('invalid-quantity')
    for (const value of [item.customWeight, item.customArmorClass]) {
      if (value != null && (!Number.isFinite(value) || value < 0)) errors.add('negative-value')
    }
    if (item.slotIndex !== null) {
      if (item.slotIndex < 0 || item.slotIndex >= record.inventoryCapacitySlots) {
        errors.add('inventory-over-capacity')
      }
      if (seenSlots.has(item.slotIndex)) errors.add('duplicate-inventory-slot')
      seenSlots.add(item.slotIndex)
    }
  }
  if (record.inventoryCapacitySlots < 0) errors.add('negative-value')

  const skillIds = record.skills.map((skill) => skill.skillId)
  if (new Set(skillIds).size !== skillIds.length) errors.add('duplicate-skill')

  const spellIds = record.spells.map((spell) => spell.spellId)
  if (new Set(spellIds).size !== spellIds.length) errors.add('duplicate-spell')

  const resources = characterResources(record)
  if (
    record.spellSlotCapacity?.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    (record.pactMagic !== undefined && (
      !Number.isSafeInteger(record.pactMagic.spent) || record.pactMagic.spent < 0 ||
      (record.pactMagic.capacityOverride !== undefined &&
        (!Number.isSafeInteger(record.pactMagic.capacityOverride) || record.pactMagic.capacityOverride < 0)) ||
      (record.pactMagic.slotLevelOverride !== undefined &&
        (!Number.isSafeInteger(record.pactMagic.slotLevelOverride) ||
          record.pactMagic.slotLevelOverride < 1 || record.pactMagic.slotLevelOverride > 9))
    )) ||
    new Set(resources.map(({ id }) => id)).size !== resources.length ||
    resources.some(({ name, current, max }) => !name.trim() ||
      !Number.isSafeInteger(current) || !Number.isSafeInteger(max) || current < 0 || current > max)
  ) errors.add(isFree ? 'invalid-free-data' : 'invalid-setup')

  if (isFree) {
    const data = record.free
    const stats = [
      record.speedOverride,
      record.armorClassOverride,
      record.initiativeBonusOverride,
      data?.spellAttack,
      data?.spellSaveDc,
      ...Object.values(data?.abilityModifiers ?? {}),
      ...Object.values(data?.savingThrows ?? {}),
      ...Object.values(data?.skillBonuses ?? {}),
    ]
    if (
      !data ||
      !Number.isSafeInteger(record.experience) ||
      stats.some((value) => value != null && !Number.isSafeInteger(value)) ||
      record.features.some(({ name, usesRemaining, maxUses }) => !name.trim() ||
        (maxUses === null ? usesRemaining !== null : !Number.isSafeInteger(maxUses) ||
          usesRemaining === null || !Number.isSafeInteger(usesRemaining) ||
          usesRemaining < 0 || usesRemaining > maxUses)) ||
      record.spells.some(({ custom }) => custom && (!custom.name.trim() ||
        (custom.level != null && (!Number.isSafeInteger(custom.level) || custom.level < 0))))
    ) errors.add('invalid-free-data')
  }

  const elements = record.elements ?? []
  const wholeFrom = (value: number | undefined, min: number) =>
    value === undefined || (Number.isSafeInteger(value) && value >= min)
  const validProgression = (entries: { level: number }[] | undefined) =>
    !entries || (new Set(entries.map(({ level }) => level)).size === entries.length &&
      entries.every(({ level }) => Number.isSafeInteger(level) && level >= 1))
  if (
    new Set(elements.map((element) => element.definition.id)).size !== elements.length ||
    record.spells.some(({ spellId, definition }) => definition && (
      definition.id !== spellId || definition.category !== 'spell' || !definition.name.trim() ||
      !wholeFrom(definition.recommendedLevel, 1) || !wholeFrom(definition.usage?.limit, 0) ||
      !wholeFrom(definition.usage?.cost?.amount, 1) ||
      !validProgression(definition.upgrades) || !validProgression(definition.scaling))) ||
    record.spells.some(({ upgradeLevel }) => !wholeFrom(upgradeLevel, 1)) ||
    elements.some(({ definition: { name, usage, recommendedLevel, upgrades, scaling }, used, upgradeLevel }) =>
      !name.trim() || !wholeFrom(used, 0) || !wholeFrom(upgradeLevel, 1) ||
      !validProgression(upgrades) || !validProgression(scaling) ||
      !wholeFrom(recommendedLevel, 1) ||
      !wholeFrom(usage?.limit, 0) || !wholeFrom(usage?.cost?.amount, 1))
  ) errors.add('invalid-element')

  return [...errors]
}

export const isValidCharacterRecord = (
  record: CharacterRecord,
  limits?: CharacterValidationLimits,
): boolean => {
  return validateCharacterRecord(record, limits).length === 0
};
