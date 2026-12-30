import { attunedItemIds } from '../../domain/attunement'
import type { CharacterRecord } from '../../domain/character'
import { findEquippedSlot } from '../../domain/equipment'
import { equipmentStats } from '../../domain/equipmentStats'
import { resolveItemProfile } from '../../domain/items'
import type { ResolvedEquipmentRules } from './config'
import type { EquipmentEntry, EquipmentRuleContext, RuleViolation } from './types'

type NamedOption = { id: string; name: string }

export type EquipmentReference = {
  classes: readonly (NamedOption & {
    armorProficiencies: readonly string[]
    weaponProficiencies: readonly string[]
  })[]
  species: readonly NamedOption[]
}

export const buildEquipmentContext = (
  record: CharacterRecord,
  reference: EquipmentReference,
): EquipmentRuleContext => {
  const cls = reference.classes.find((entry) => entry.id === record.classId)
  const names = new Map([...reference.classes, ...reference.species].map(({ id, name }) => [id, name]))
  const nameOf = (id: string) => names.get(id) ?? id
  const attuned = attunedItemIds(record)
  const entries = record.inventory.flatMap((item): EquipmentEntry[] => {
    const slotId = findEquippedSlot(record.equipment, item.id)
    const attunedIndex = attuned.indexOf(item.id)
    if (!slotId && attunedIndex < 0) return []
    return [
      { item: resolveItemProfile(item), slotId, attunedIndex: attunedIndex < 0 ? null : attunedIndex },
    ]
  })
  return {
    level: record.level,
    classId: record.classId,
    className: nameOf(record.classId),
    speciesId: record.speciesId,
    speciesName: nameOf(record.speciesId),
    abilities: equipmentStats(record).abilities,
    unassignedAbilities: record.setup?.unassignedAbilities,
    armorProficiencies: cls?.armorProficiencies ?? null,
    weaponProficiencies: cls?.weaponProficiencies ?? null,
    nameOf,
    entries,
  }
}

/** Reports what the rules say. It never decides whether an item may be equipped. */
export const evaluateEquipment = (
  context: EquipmentRuleContext,
  rules: ResolvedEquipmentRules,
): RuleViolation[] => {
  const violations: RuleViolation[] = []
  for (const entry of context.entries) {
    for (const checkId of rules.enabledChecks) {
      // An attuned item in the bag matters only for the attunement count.
      if (!entry.slotId && checkId !== 'attunement-limit') continue
      const key = `${entry.item.id}:${checkId}`
      if (rules.mutedWarnings.includes(key)) continue
      const finding = rules.ruleset.checks[checkId]?.(
        entry,
        context,
        rules.attunementLimit ?? Number.POSITIVE_INFINITY,
      )
      if (finding) {
        violations.push({ ...finding, key, checkId, itemId: entry.item.id, itemName: entry.item.name })
      }
    }
  }
  return violations
}

/**
 * Warnings a change would introduce. Mutual problems (two suits of armor) are reported
 * once, from the side of the item being changed.
 */
export const introducedViolations = (
  before: readonly RuleViolation[],
  after: readonly RuleViolation[],
  changedItemId: string,
): RuleViolation[] => {
  const known = new Set(before.map((violation) => violation.key))
  const fresh = after.filter((violation) => !known.has(violation.key))
  const own = new Set(
    fresh.filter((violation) => violation.itemId === changedItemId).map(({ checkId }) => checkId),
  )
  return fresh.filter(
    (violation) => violation.itemId === changedItemId || !own.has(violation.checkId),
  )
}
