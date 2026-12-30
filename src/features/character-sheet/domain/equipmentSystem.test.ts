import { describe, expect, it } from 'vitest'
import { InMemoryCharacterRepository } from '../services/characterRepository'
import { setAttuned } from './attunement'
import {
  createCharacterRecord,
  type CharacterRecord,
  type EquipmentRecord,
  type InventoryItemRecord,
} from './character'
import { equipInSlot, forgetItem, normalizeEquipment, suggestSlot, unequipItem } from './equipment'
import { EXTRA_SLOT_IDS, PRIMARY_SLOT_IDS } from './equipmentSlots'
import { equipmentStats } from './equipmentStats'

const bagItem = (id: string, extra: Partial<InventoryItemRecord> = {}): InventoryItemRecord => ({
  id,
  catalogItemId: null,
  customName: id,
  description: null,
  quantity: 1,
  slotIndex: null,
  ...extra,
})

const hero = (inventory: InventoryItemRecord[], equipment: EquipmentRecord = { slots: {} }): CharacterRecord => {
  return {
    ...createCharacterRecord({
      name: 'Bram',
      speciesId: 'human',
      classId: 'fighter',
      backgroundId: 'soldier',
      abilities: { str: 14, dex: 12, con: 14, int: 10, wis: 12, cha: 10 },
      maxHp: 12,
    }),
    inventory,
    equipment,
  }
}

describe('equipment slots', () => {
  it('has 14 body slots and 10 extra slots', () => {
    expect(PRIMARY_SLOT_IDS).toHaveLength(14)
    expect(EXTRA_SLOT_IDS).toHaveLength(10)
  })

  it('equips, replaces, swaps and unequips without duplicating an item', () => {
    let equipment: EquipmentRecord = { slots: {} }
    equipment = equipInSlot(equipment, 'a', 'ring-1')
    equipment = equipInSlot(equipment, 'b', 'ring-2')
    equipment = equipInSlot(equipment, 'a', 'ring-2')
    expect(equipment.slots).toEqual({ 'ring-1': 'b', 'ring-2': 'a' })
    equipment = equipInSlot(equipment, 'c', 'ring-1')
    expect(equipment.slots).toEqual({ 'ring-1': 'c', 'ring-2': 'a' })
    equipment = equipInSlot(equipment, 'c', 'extra-10')
    expect(equipment.slots).toEqual({ 'extra-10': 'c', 'ring-2': 'a' })
    expect(unequipItem(equipment, 'a').slots).toEqual({ 'extra-10': 'c' })
  })

  it('suggests a free fitting slot, an extra slot, or nothing', () => {
    const equipment: EquipmentRecord = { slots: { 'ring-1': 'a', 'extra-1': 'b', head: 'c' } }
    expect(suggestSlot(equipment, ['ring-1', 'ring-2'])).toBe('ring-2')
    expect(suggestSlot(equipment, [])).toBe('extra-2')
    expect(suggestSlot(equipment, ['head'])).toBeNull()
  })
})

describe('stored equipment', () => {
  it('migrates the old model when a character is read', async () => {
    const legacy = {
      mainHandItemInstanceId: 'sword',
      offHandItemInstanceId: 'dagger',
      armorItemInstanceId: 'mail',
      shieldItemInstanceId: 'shield',
      accessoryItemInstanceIds: ['charm', 'missing'],
    } as unknown as EquipmentRecord
    const repo = new InMemoryCharacterRepository()
    const saved = await repo.save(
      hero(['sword', 'dagger', 'mail', 'shield', 'charm'].map((id) => bagItem(id)), legacy),
    )
    const loaded = await repo.get(saved.id)
    expect(loaded?.equipment.slots).toEqual({
      'main-hand': 'sword',
      'off-hand': 'dagger',
      chest: 'mail',
      'extra-1': 'shield',
      'extra-2': 'charm',
    })
    expect(loaded?.inventory).toHaveLength(5)
  })

  it('keeps current equipment and drops dangling references', () => {
    const record = hero([bagItem('hat')], { slots: { head: 'hat', feet: 'gone' } })
    expect(normalizeEquipment(record).equipment.slots).toEqual({ head: 'hat' })
  })

  it('forgets an item everywhere, while unequipping keeps its attunement', () => {
    const record = setAttuned(hero([bagItem('hat')], { slots: { head: 'hat' } }), 'hat', true)
    const unequipped = { ...record, equipment: unequipItem(record.equipment, 'hat') }
    expect(unequipped.attunedItemInstanceIds).toEqual(['hat'])
    const forgotten = forgetItem(record, 'hat')
    expect(forgotten.equipment.slots).toEqual({})
    expect(forgotten.attunedItemInstanceIds).toEqual([])
  })
})

describe('equipmentStats', () => {
  const crown = bagItem('crown', { customTraits: { bonuses: { ac: 1, str: 2, savingThrows: 1 } } })

  it('counts bonuses only while the item is equipped and its bonuses are on', () => {
    expect(equipmentStats(hero([crown])).bonuses).toEqual({})
    const equipped = hero([crown], { slots: { 'extra-1': 'crown' } })
    expect(equipmentStats(equipped)).toMatchObject({
      bonuses: { ac: 1, str: 2, savingThrows: 1 },
      abilities: { str: 16 },
    })
    const off = hero([{ ...crown, bonusesDisabled: true }], equipped.equipment)
    expect(equipmentStats(off)).toMatchObject({ bonuses: {}, abilities: { str: 14 } })
  })

  it('never changes a manually overridden ability', () => {
    const record = hero([crown], { slots: { head: 'crown' } })
    expect(equipmentStats({ ...record, abilityOverrides: { str: 18 } }).abilities.str).toBe(18)
  })

  it('counts one suit of armor and one shield, also from extra slots', () => {
    const record = hero(
      [
        bagItem('leather', { catalogItemId: 'leather-armor' }),
        bagItem('plate', { catalogItemId: 'plate-armor' }),
        bagItem('s1', { catalogItemId: 'shield' }),
        bagItem('s2', { catalogItemId: 'shield' }),
      ],
      { slots: { 'extra-1': 'plate', chest: 'leather', 'extra-2': 's1', 'extra-3': 's2' } },
    )
    expect(equipmentStats(record)).toMatchObject({ armor: { base: 11 }, shieldBonus: 2 })
  })
})
