import { ABILITY_IDS, type CharacterRecord } from './character'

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

export type CharacterValidationLimits = {
  maxLevel?: number
}

export function validateCharacterRecord(
  record: CharacterRecord,
  limits?: CharacterValidationLimits,
): CharacterValidationError[] {
  const errors = new Set<CharacterValidationError>()
  const maxLevel = limits?.maxLevel ?? 20

  if (!record.name.trim()) errors.add('name-required')
  if (!Number.isInteger(record.level) || record.level < 1 || record.level > maxLevel) {
    errors.add('level-out-of-range')
  }

  for (const ability of ABILITY_IDS) {
    const value = record.abilities[ability]
    const override = record.abilityOverrides[ability]
    if (!Number.isFinite(value) || value < 1 || value > 30) errors.add('ability-out-of-range')
    if (override !== undefined && (!Number.isFinite(override) || override < 1 || override > 30)) {
      errors.add('ability-out-of-range')
    }
  }

  if (
    !Number.isFinite(record.maxHp) ||
    record.maxHp <= 0 ||
    !Number.isFinite(record.currentHp) ||
    record.currentHp < 0 ||
    record.currentHp > record.maxHp ||
    !Number.isFinite(record.tempHp) ||
    record.tempHp < 0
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

  return [...errors]
}

export function isValidCharacterRecord(
  record: CharacterRecord,
  limits?: CharacterValidationLimits,
): boolean {
  return validateCharacterRecord(record, limits).length === 0
}
