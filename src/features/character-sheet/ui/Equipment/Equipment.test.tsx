import { characterInitiative } from '../../domain/equipmentStats'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCharacterRecord,
  type CharacterRecord,
  type InventoryItemRecord,
} from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterSheet } from '../CharacterSheet/CharacterSheet'

afterEach(cleanup)

const item = (id: string, extra: Partial<InventoryItemRecord> = {}): InventoryItemRecord => ({
  id,
  catalogItemId: id,
  customName: null,
  description: null,
  quantity: 1,
  slotIndex: null,
  ...extra,
})

const renderWizard = async (inventory: InventoryItemRecord[], extra: Partial<CharacterRecord> = {}) => {
  const repo = new InMemoryCharacterRepository()
  const hero = await repo.save({
    ...createCharacterRecord({
      name: 'Mira',
      speciesId: 'species.elf',
      classId: 'class.wizard',
      backgroundId: 'background.sage',
      abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 12, cha: 10 },
      maxHp: 8,
    }),
    inventory: inventory.map((entry, slotIndex) => ({ ...entry, slotIndex })),
    ...extra,
  })
  render(
    <CharacterSheet
      character={hero}
      repository={repo}
      onBack={vi.fn()}
    />,
  )
  const stored = async () => {
    const record = await repo.get(hero.id)
    if (!record) throw new Error('Character is missing')
    return record
  }
  return { stored }
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const armorClass = () => screen.getAllByText('AC')[0].nextElementSibling?.textContent

describe('Equipment', () => {
  it('shows all 14 body slots and 10 extra slots', async () => {
    await renderWizard([])
    const doll = screen.getByRole('group', { name: 'Equipment' })
    expect(within(doll).getAllByRole('button', { name: /: Empty$/ })).toHaveLength(14)
    click('Extra slots, 0 of 10 used')
    const extras = screen.getByRole('dialog', { name: 'Extra slots' })
    expect(within(extras).getAllByRole('button', { name: /^Extra \d+: Empty$/ })).toHaveLength(10)
  })

  it('warns, lets the player cancel or equip anyway, and explains the indicator', async () => {
    const { stored } = await renderWizard([item('plate-armor')])
    click('Chest: Empty')
    click('Plate Armor')

    const warning = screen.getByRole('alertdialog', { name: 'Plate Armor' })
    expect(warning).toHaveTextContent('Волшебник has no training with heavy armor.')
    expect(warning).toHaveTextContent('you cannot cast spells')
    expect(warning).toHaveTextContent('Requires STR 15, you have 8.')
    fireEvent.click(within(warning).getByRole('button', { name: 'Cancel' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Chest: Empty' })).toBeInTheDocument()

    click('Chest: Empty')
    click('Plate Armor')
    click('Equip anyway')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chest: Plate Armor' })).toBeInTheDocument()
    // The item works; the penalty (Speed -10) is not applied.
    expect(armorClass()).toBe('18')
    expect(screen.getByText('30 ft')).toBeInTheDocument()

    click('Rule warnings for Plate Armor')
    expect(screen.getByRole('dialog', { name: 'Warnings: Plate Armor' })).toHaveTextContent(
      'Speed is reduced by 10 feet',
    )
    await waitFor(async () => expect((await stored()).equipment.slots.chest).toBe('plate-armor'), {
      timeout: 2000,
    })
  })

  it('switches modes without unequipping and restores warnings', async () => {
    const { stored } = await renderWizard([item('plate-armor'), item('shield')], {
      equipment: { slots: { chest: 'plate-armor' } },
    })
    expect(screen.getByRole('button', { name: 'Rule warnings for Plate Armor' })).toBeInTheDocument()

    click('Equipment rules: Standard')
    fireEvent.click(screen.getByRole('radio', { name: 'Free' }))
    click('Close Equipment rules')
    expect(screen.queryByRole('button', { name: /^Rule warnings/ })).not.toBeInTheDocument()
    click('Off Hand: Empty')
    click('Shield')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    click('Equipment rules: Free')
    fireEvent.click(screen.getByRole('radio', { name: 'Homebrew' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Shield training' }))
    click('Close Equipment rules')
    expect(screen.getByRole('button', { name: 'Rule warnings for Plate Armor' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rule warnings for Shield' })).not.toBeInTheDocument()

    // A single warning can be muted and restored.
    click('Rule warnings for Plate Armor')
    fireEvent.click(screen.getAllByRole('button', { name: 'Mute this warning' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Mute this warning' }))
    click('Close Warnings: Plate Armor')
    expect(screen.queryByRole('button', { name: /^Rule warnings/ })).not.toBeInTheDocument()
    click('Equipment rules: Homebrew')
    click('Restore warning Plate Armor: Armor training')
    click('Close Equipment rules')
    expect(screen.getByRole('button', { name: 'Rule warnings for Plate Armor' })).toBeInTheDocument()

    await waitFor(
      async () =>
        expect((await stored()).equipment.slots).toEqual({
          chest: 'plate-armor',
          'off-hand': 'shield',
        }),
      { timeout: 2000 },
    )
  })

  it('keeps attunement and bonuses independent of equipment', async () => {
    const charm = item('charm', {
      catalogItemId: null,
      customName: 'Moon Charm',
      customEquipType: 'accessory',
      customTraits: { wearSlot: 'neck', requiresAttunement: true, bonuses: { ac: 2 } },
    })
    const { stored } = await renderWizard([charm])
    expect(armorClass()).toBe('12')

    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))
    click(/^Moon Charm, slot/)
    fireEvent.click(screen.getByRole('checkbox', { name: /^Attuned/ }))
    click('Equip Moon Charm')
    // Already attuned, so there is nothing to warn about.
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(armorClass()).toBe('14')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Apply bonuses while equipped' }))
    expect(armorClass()).toBe('12')
    click('Unequip')

    await waitFor(
      async () => {
        const record = await stored()
        expect(record.equipment.slots).toEqual({})
        expect(record.attunedItemInstanceIds).toEqual(['charm'])
      },
      { timeout: 2000 },
    )
  })

  it('moves an equipped item to another slot and asks when the obvious slot is taken', async () => {
    const ring = (id: string) =>
      item(id, {
        catalogItemId: null,
        customName: id,
        customEquipType: 'accessory',
        customTraits: { wearSlot: 'ring' },
      })
    await renderWizard([ring('Ruby'), ring('Opal'), ring('Jade')], {
      equipment: { slots: { 'ring-1': 'Ruby', 'ring-2': 'Opal' } },
    })
    click('Ring 1: Ruby')
    click('Change slot')
    click(/^Ring 2\s?Replaces/)
    expect(screen.getByRole('button', { name: 'Ring 1: Opal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ring 2: Ruby' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))
    click(/^Jade, slot/)
    click('Equip Jade')
    const dialog = screen.getByRole('dialog', { name: 'Slot for Jade' })
    fireEvent.click(within(dialog).getByRole('button', { name: /Replaces Opal/ }))
    click('Close item details')
    fireEvent.click(screen.getByRole('tab', { name: 'Character' }))
    expect(screen.getByRole('button', { name: 'Ring 1: Jade' })).toBeInTheDocument()
  })

  it('creates a custom item with its own rules and stores only filled fields', async () => {
    const { stored } = await renderWizard([])
    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))
    click('+ Add Item')
    fireEvent.click(screen.getByRole('tab', { name: 'Custom Item' }))
    const type = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    type('Custom item name', 'Storm Crown')
    type('Custom item type', 'accessory')
    type('Custom item worn on', 'head')
    expect(screen.queryByLabelText('Custom item bonus Initiative')).toBeNull()
    type('Custom item bonus DEX', '-2')
    type('Custom item required level', '5')
    type('Custom item effects', 'Lightning obeys you.')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Воин' }))
    click('Create Item')

    click(/^Storm Crown, slot/)
    expect(screen.getByText('Lightning obeys you.')).toBeInTheDocument()
    click('Equip Storm Crown')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Made for: Воин. You are a Волшебник.')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Requires level 5, you are level 1.')
    click('Equip anyway')
    expect(screen.queryByText('Initiative')).toBeNull()

    await waitFor(
      async () => {
        const record = await stored()
        expect(characterInitiative(record)).toBe(1)
        expect(record.equipment.slots.head).toBe(record.inventory[0].id)
        expect(record.inventory[0].customTraits).toEqual({
          wearSlot: 'head',
          minLevel: 5,
          classIds: ['class.fighter'],
          effects: 'Lightning obeys you.',
          bonuses: { dex: -2 },
        })
      },
      { timeout: 2000 },
    )
  })
})
