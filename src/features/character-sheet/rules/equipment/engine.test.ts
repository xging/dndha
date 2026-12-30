import { describe, expect, it } from 'vitest'
import { CLASSES, SPECIES } from '../../compendium'
import {
  createCharacterRecord,
  type CharacterRecord,
  type CustomItemTraits,
  type EquipmentRecord,
  type InventoryItemRecord,
} from '../../domain/character'
import { DEFAULT_EQUIPMENT_RULES, resolveEquipmentRules, type EquipmentRulesConfig } from './config'
import { resolveItemProfile } from '../../domain/items'
import { hasArmorTraining } from './dnd5e2024'
import { buildEquipmentContext, evaluateEquipment, introducedViolations } from './engine'
import type { EquipmentRuleset } from './types'

type Gear = Partial<Record<keyof EquipmentRecord['slots'], string | InventoryItemRecord>>

const catalog = (id: string): InventoryItemRecord => ({
  id,
  catalogItemId: id,
  customName: null,
  description: null,
  quantity: 1,
  slotIndex: null,
})

const custom = (
  id: string,
  customTraits: CustomItemTraits,
  customEquipType: InventoryItemRecord['customEquipType'] = 'accessory',
): InventoryItemRecord => ({
  ...catalog(id),
  catalogItemId: null,
  customName: id,
  customEquipType,
  customTraits,
})

const hero = (classId: string, gear: Gear, extra: Partial<CharacterRecord> = {}): CharacterRecord => {
  const items = Object.values(gear).map((entry) => (typeof entry === 'string' ? catalog(entry) : entry))
  return {
    ...createCharacterRecord({
      name: 'Test',
      speciesId: 'human',
      classId,
      backgroundId: 'soldier',
      level: 3,
      abilities: { str: 16, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
      maxHp: 20,
    }),
    inventory: items,
    equipment: {
      slots: Object.fromEntries(Object.keys(gear).map((slotId, index) => [slotId, items[index].id])),
    },
    ...extra,
  }
}

const evaluate = (record: CharacterRecord, config: Partial<EquipmentRulesConfig> = {}) =>
  evaluateEquipment(
    buildEquipmentContext(record, { classes: CLASSES, species: SPECIES }),
    resolveEquipmentRules({ ...DEFAULT_EQUIPMENT_RULES, ...config }),
  )
const checks = (record: CharacterRecord, config?: Partial<EquipmentRulesConfig>) =>
  evaluate(record, config).map(({ checkId }) => checkId)

describe('proficiency', () => {
  it('recognizes weapons named individually, ignoring case', () => {
    expect(checks(hero('class.rogue', { 'main-hand': 'rapier' }))).toEqual([])
    expect(checks(hero('class.monk', { 'main-hand': 'shortsword' }))).toEqual([])
    expect(checks(hero('class.wizard', { 'main-hand': 'light-crossbow' }))).toEqual([])
    expect(checks(hero('class.wizard', { 'main-hand': 'longsword' }))).toEqual(['weapon-proficiency'])
  })

  it('checks armor and shield training, including nonmetal limits', () => {
    expect(checks(hero('class.fighter', { chest: 'plate-armor', 'off-hand': 'shield' }))).toEqual([])
    expect(checks(hero('class.wizard', { chest: 'leather-armor', 'off-hand': 'shield' }))).toEqual([
      'armor-proficiency',
      'shield-proficiency',
    ])
    expect(checks(hero('class.druid', { chest: 'hide-armor', 'off-hand': 'shield' }))).toEqual(['armor-proficiency'])
    expect(hasArmorTraining(resolveItemProfile(catalog('scale-mail')), ['medium armor (nonmetal)'])).toBe('nonmetal-only')
  })

  it('does not judge what it does not know', () => {
    expect(checks(hero('homebrew-class', { 'main-hand': 'longsword' }))).toEqual([])
    expect(checks(hero('wizard', { 'main-hand': custom('Blade', {}, 'weapon') }))).toEqual([])
  })

  it('does not claim conditional martial proficiency is absent without weapon properties', () => {
    expect(checks(hero('class.rogue', { 'main-hand': 'rapier' }))).toEqual([])
    expect(checks(hero('class.monk', { 'main-hand': 'shortsword' }))).toEqual([])
    expect(checks(hero('class.wizard', { 'main-hand': 'longsword' }))).toEqual(['weapon-proficiency'])
  })
})

describe('other checks', () => {
  it('reports requirements with a reason and a consequence', () => {
    const weak = { abilities: { str: 8, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }
    const [violation] = evaluate(hero('fighter', { chest: 'plate-armor' }, weak))
    expect(violation).toMatchObject({
      checkId: 'ability-requirement',
      itemName: 'Plate Armor',
      reason: 'Requires STR 15, you have 8.',
    })
    expect(violation.consequence).toContain('Speed')
  })

  it('checks class, species, level, attunement and special restrictions of a custom item', () => {
    const relic = custom('Relic', {
      classIds: ['wizard'],
      speciesIds: ['elf'],
      minLevel: 5,
      requiresAttunement: true,
      restriction: 'Sworn to the moon',
    })
    expect(checks(hero('fighter', { 'extra-1': relic }))).toEqual([
      'class-restriction',
      'species-restriction',
      'level-requirement',
      'attunement-required',
      'special-restriction',
    ])
    expect(
      checks(
        hero('wizard', { 'extra-1': custom('Relic', { classIds: ['wizard'], requiresAttunement: true }) }, {
          attunedItemInstanceIds: ['Relic'],
        }),
      ),
    ).toEqual([])
  })

  it('counts attuned items in the bag and flags only those past the limit', () => {
    const record = hero(
      'fighter',
      { neck: custom('d', { wearSlot: 'neck' }) },
      { attunedItemInstanceIds: ['a', 'b', 'c', 'd'] },
    )
    record.inventory.push(...['a', 'b', 'c'].map((id) => custom(id, {})))
    expect(evaluate(record).map(({ key }) => key)).toEqual(['d:attunement-limit'])
  })

  it('finds two-handed problems, conflicts and unusual slots', () => {
    expect(checks(hero('fighter', { 'main-hand': 'greatsword' }))).toEqual([])
    expect(checks(hero('fighter', { 'main-hand': 'greatsword', 'off-hand': 'shield' }))).toEqual([
      'two-handed',
      'two-handed',
    ])
    expect(checks(hero('fighter', { chest: 'plate-armor', 'extra-1': 'breastplate' }))).toEqual([
      'item-conflict',
      'item-conflict',
    ])
    expect(
      checks(
        hero('fighter', {
          'extra-1': custom('x', { conflictTag: 'Crown' }),
          'extra-2': custom('y', { conflictTag: 'crown' }),
        }),
      ),
    ).toEqual(['item-conflict', 'item-conflict'])
    expect(checks(hero('fighter', { head: 'dagger' }))).toEqual(['unusual-slot'])
    expect(checks(hero('fighter', { 'extra-1': 'dagger' }))).toEqual([])
  })

  it('reports a mutual problem once, from the changed item', () => {
    const before = evaluate(hero('fighter', { 'main-hand': 'greatsword' }))
    const after = evaluate(hero('fighter', { 'main-hand': 'greatsword', 'off-hand': 'shield' }))
    expect(introducedViolations(before, after, 'shield').map(({ key }) => key)).toEqual([
      'shield:two-handed',
    ])
    expect(introducedViolations(after, after, 'shield')).toEqual([])
  })
})

describe('rules configuration', () => {
  const record = hero('class.wizard', { 'main-hand': 'greatsword', 'off-hand': 'shield' })

  it('disables every check in Free mode', () => {
    expect(checks(record).length).toBeGreaterThan(0)
    expect(checks(record, { mode: 'free' })).toEqual([])
  })

  it('applies Homebrew choices only in Homebrew mode', () => {
    const homebrew: EquipmentRulesConfig['homebrew'] = {
      disabledChecks: ['two-handed'],
      attunementLimit: 0,
      mutedWarnings: ['shield:shield-proficiency'],
    }
    expect(checks(record, { mode: 'homebrew', homebrew })).toEqual(['weapon-proficiency'])
    expect(checks(record, { mode: 'standard', homebrew })).toContain('two-handed')
    const attuned = { ...record, attunedItemInstanceIds: ['shield'] }
    expect(checks(attuned, { mode: 'homebrew', homebrew })).toContain('attunement-limit')
    expect(checks(attuned)).not.toContain('attunement-limit')
  })

  it('accepts another rule set without changes to equipment', () => {
    const house: EquipmentRuleset = {
      id: 'house',
      label: 'House',
      attunementLimit: 5,
      checks: {
        'special-restriction': ({ item }) =>
          item.name === 'Shield' ? { reason: 'No shields here', consequence: 'None' } : null,
      },
    }
    const rules = resolveEquipmentRules({ ...DEFAULT_EQUIPMENT_RULES, rulesetId: 'house' }, [house])
    const context = buildEquipmentContext(record, { classes: CLASSES, species: SPECIES })
    expect(rules.attunementLimit).toBe(5)
    expect(evaluateEquipment(context, rules).map(({ reason }) => reason)).toEqual(['No shields here'])
  })
})
