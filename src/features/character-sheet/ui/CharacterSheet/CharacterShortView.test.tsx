import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterSheet } from './CharacterSheet'
import { DEFAULT_FULL_BODY_IMAGE } from '../CharacterShortView/CharacterShortView'

afterEach(cleanup)

function makeFighter() {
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

describe('CharacterShortView & RPG Inventory', () => {
  it('renders default silhouette, switches between Short View and Full View with shared state', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        initialViewMode="short"
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    const img = screen.getByAltText('Default character silhouette') as HTMLImageElement
    expect(img.getAttribute('src')).toBe(DEFAULT_FULL_BODY_IMAGE)

    // Adjust HP in Short View
    fireEvent.click(screen.getByRole('button', { name: 'Decrease HP by 5' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    // Switch to Full View and verify same HP state
    fireEvent.click(screen.getByRole('button', { name: 'Full View' }))
    expect(screen.getByText('19')).toBeInTheDocument()

    // Switch back to Short View
    fireEvent.click(screen.getByRole('button', { name: 'Short View' }))
    expect(screen.getByAltText('Default character silhouette')).toBeInTheDocument()
  })

  it('shows Empty State on Spells tab for non-casters and supports Skills tab', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        initialViewMode="short"
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    expect(screen.getByText(/does not have spellcasting/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    expect(screen.getByText('Athletics')).toBeInTheDocument()
  })

  it('adds custom & catalog items, moves slots, and merges identical stacks', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeFighter())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        initialViewMode="short"
        onBack={vi.fn()}
        onEdit={vi.fn()}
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
})
