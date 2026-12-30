import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterSheet } from './CharacterSheet'
import { DEFAULT_FULL_BODY_IMAGE } from './tabs/CharacterOverviewTab'

afterEach(cleanup)

const makeFighter = () => {
  return {
    ...createCharacterRecord({
      name: 'Bram',
      speciesId: 'human',
      classId: 'fighter',
      backgroundId: 'soldier',
      level: 3,
      abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 10 },
      maxHp: 30,
    }),
    currentHp: 24,
  }
}

describe('Character Sheet & RPG Inventory', () => {
  it('renders default silhouette, shares HP across all four tabs', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    const img = screen.getByAltText('Default character silhouette') as HTMLImageElement
    expect(img.getAttribute('src')).toBe(DEFAULT_FULL_BODY_IMAGE)

    fireEvent.click(screen.getByRole('button', { name: 'Decrease HP by 5' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    expect(screen.queryByRole('button', { name: /Full View|Short View/ })).toBeNull()
    expect(screen.queryByText('Initiative')).toBeNull()
    for (const name of ['Inventory', 'Skills', 'Spells', 'Character']) {
      fireEvent.click(screen.getByRole('tab', { name }))
      expect(screen.getByRole('group', { name: 'Hit Points' })).toHaveTextContent('19 / 30')
    }
    expect(screen.getByAltText('Default character silhouette')).toBeInTheDocument()
  })

  it('shows Empty State on Spells tab for non-casters and supports Skills tab', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    expect(screen.getByText('No spells learned yet.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+ Add spell' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    expect(screen.getByText('Атлетика')).toBeInTheDocument()
  })

  it('uses legacy artwork for both images and clears both on removal', async () => {
    const repo = new InMemoryCharacterRepository()
    const portrait = 'data:image/webp;base64,AAAA'
    const figure = 'data:image/webp;base64,BBBB'
    const hero = await repo.save({ ...makeFighter(), portraitDataUrl: portrait, fullBodyImageDataUrl: figure })
    render(
      <CharacterSheet character={hero} repository={repo} onBack={vi.fn()} />,
    )

    expect(screen.getByRole('img', { name: 'Bram portrait' })).toHaveAttribute('src', figure)
    expect(screen.getByRole('banner').querySelector('img')).toHaveAttribute('src', figure)
    fireEvent.click(screen.getByRole('button', { name: 'Remove character photo' }))
    expect(screen.getByAltText('Default character silhouette')).toBeInTheDocument()
    expect(screen.getByRole('banner').querySelector('img')).toBeNull()
    await waitFor(async () => expect((await repo.get(hero.id))?.portraitDataUrl).toBeNull())
    expect((await repo.get(hero.id))?.fullBodyImageDataUrl).toBeUndefined()
  })

  it('adds custom & catalog items, moves slots, and merges identical stacks', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))

    // Add two Potions of Healing into slots 1 and 2
    fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Potion of Healing' }))

    fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Potion of Healing' }))

    // Move slot 1 onto slot 2 -> should stack to x2
    fireEvent.click(screen.getByRole('button', { name: /Potion of Healing, slot 1/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    fireEvent.click(screen.getByRole('button', { name: /Potion of Healing, slot 2/i }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    let persisted = await repo.get(hero.id)
    expect(persisted?.inventory).toHaveLength(1)
    expect(persisted?.inventory[0].quantity).toBe(2)

    // Add a custom item with icon
    fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Custom Item' }))
    fireEvent.change(screen.getByLabelText('Custom item name'), {
      target: { value: 'Moon Key' },
    })
    fireEvent.click(screen.getByRole('radio', { name: 'Key' }))
    fireEvent.click(screen.getByRole('button', { name: 'Create Item' }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    persisted = await repo.get(hero.id)
    expect(persisted?.inventory.some((i) => i.customName === 'Moon Key' && i.customIconId === 'key')).toBe(
      true,
    )
  })

  it('equips custom weapon, armor, shield and accessory, updating AC', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())
    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )
    const openTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }))
    const equipment = async () => (await repo.get(hero.id))?.equipment
    const idOf = async (name: string) =>
      (await repo.get(hero.id))?.inventory.find((item) => item.customName === name)?.id
    const add = (name: string, type: string, armorClass?: string) => {
      fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
      fireEvent.click(screen.getByRole('tab', { name: 'Custom Item' }))
      fireEvent.change(screen.getByLabelText('Custom item name'), { target: { value: name } })
      fireEvent.change(screen.getByLabelText('Custom item type'), { target: { value: type } })
      if (armorClass) {
        fireEvent.change(screen.getByLabelText('Custom item armor class'), {
          target: { value: armorClass },
        })
      }
      fireEvent.click(screen.getByRole('button', { name: 'Create Item' }))
    }
    const equip = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}, slot`) }))
      fireEvent.click(screen.getByRole('button', { name: `Equip ${name}` }))
      fireEvent.click(screen.getByRole('button', { name: 'Close item details' }))
    }

    openTab('Inventory')
    add('Moonblade', 'weapon')
    add('Dusk Plate', 'medium-armor', '15')
    add('Star Shield', 'shield', '3')
    add('Lucky Charm', 'accessory')
    add('Old Letter', '')
    equip('Moonblade')
    equip('Dusk Plate')
    equip('Star Shield')
    equip('Lucky Charm')
    // An item without a type still has a place.
    equip('Old Letter')

    // Base 15 + DEX 12 (+1) + shield 3
    expect(screen.getByText('19')).toBeInTheDocument()
    await waitFor(
      async () =>
        expect(await equipment()).toEqual({
          slots: {
            'main-hand': await idOf('Moonblade'),
            'off-hand': await idOf('Star Shield'),
            chest: await idOf('Dusk Plate'),
            'extra-1': await idOf('Lucky Charm'),
            'extra-2': await idOf('Old Letter'),
          },
        }),
      { timeout: 2000 },
    )

    // Changing the type keeps the item equipped; the shield bonus simply stops counting.
    fireEvent.click(screen.getByRole('button', { name: /^Star Shield, slot/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText('Edit custom item armor class')).toHaveValue(3)
    fireEvent.change(screen.getByLabelText('Edit custom item type'), { target: { value: 'weapon' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByRole('button', { name: 'Unequip' })).toBeInTheDocument()
    expect(screen.getByText('16')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close item details' }))

    // Removing the last piece by quantity also unequips it.
    fireEvent.click(screen.getByRole('button', { name: /^Dusk Plate, slot/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity of Dusk Plate' }))
    await waitFor(async () => expect((await equipment())?.slots.chest).toBeUndefined(), {
      timeout: 2000,
    })
  })

  it('stores, shows, edits and keeps apart custom item damage, cost and weight', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())
    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))

    const addBlade = (stats?: { damage: string; cost: string; weight: string }) => {
      fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
      fireEvent.click(screen.getByRole('tab', { name: 'Custom Item' }))
      fireEvent.change(screen.getByLabelText('Custom item name'), { target: { value: 'Moonblade' } })
      if (stats) {
        fireEvent.change(screen.getByLabelText('Custom item damage'), {
          target: { value: stats.damage },
        })
        fireEvent.change(screen.getByLabelText('Custom item cost'), { target: { value: stats.cost } })
        fireEvent.change(screen.getByLabelText('Custom item weight in pounds'), {
          target: { value: stats.weight },
        })
      }
      fireEvent.click(screen.getByRole('button', { name: 'Create Item' }))
    }

    addBlade({ damage: ' 1d8 radiant ', cost: '300 gp', weight: '2.5' })
    addBlade()

    fireEvent.click(screen.getByRole('button', { name: 'Moonblade, slot 1' }))
    expect(screen.getByText('1d8 radiant')).toBeInTheDocument()
    expect(screen.getByText('300 gp')).toBeInTheDocument()
    expect(screen.getByText('2.5 lb')).toBeInTheDocument()

    // Quantity changed before opening the form must survive the edit.
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity of Moonblade' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText('Edit custom item damage')).toHaveValue('1d8 radiant')
    fireEvent.change(screen.getByLabelText('Edit custom item cost'), { target: { value: '450 gp' } })
    fireEvent.change(screen.getByLabelText('Edit custom item weight in pounds'), {
      target: { value: '' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText('450 gp')).toBeInTheDocument()
    expect(screen.queryByText('Weight')).not.toBeInTheDocument()

    // Same name and icon but different stats: slots swap instead of merging.
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    fireEvent.click(screen.getByRole('button', { name: 'Moonblade, slot 2' }))

    await waitFor(
      async () => {
        const inventory = (await repo.get(hero.id))?.inventory ?? []
        expect(inventory).toHaveLength(2)
        expect(inventory.find((item) => item.slotIndex === 1)).toMatchObject({
          customDamage: '1d8 radiant',
          customCost: '450 gp',
          customWeight: null,
          quantity: 2,
        })
      },
      { timeout: 2000 },
    )
  })

  it('keeps skills, passive scores and saving throws in distinct layouts', () => {
    const repo = new InMemoryCharacterRepository()
    render(
      <CharacterSheet character={makeFighter()} repository={repo} onBack={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    expect(document.querySelector('.content-list')).toBeInTheDocument()
    expect(document.querySelector('.sheet-passive-list')).toBeInTheDocument()
    expect(document.querySelector('.sheet-saving-list')).toBeInTheDocument()
    expect(screen.getByText('Passive scores')).toBeInTheDocument()
    expect(screen.getByText('Saving Throws')).toBeInTheDocument()
  })

  it('shows a compact counter instead of pips when a spell level has more than five slots', () => {
    const repo = new InMemoryCharacterRepository()
    const wizard = {
      ...createCharacterRecord({
        name: 'Zephyr',
        speciesId: 'human',
        classId: 'wizard',
        backgroundId: 'sage',
        level: 12,
        abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 10 },
        maxHp: 80,
      }),
      spellSlotCapacity: [4, 12],
    }
    render(
      <CharacterSheet character={wizard} repository={repo} onBack={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    fireEvent.click(screen.getByRole('button', { name: 'Spell mechanics' }))
    expect(screen.getByText('12/12')).toBeInTheDocument()
    expect(document.querySelectorAll('.short-pips')).toHaveLength(1)
  })
})
