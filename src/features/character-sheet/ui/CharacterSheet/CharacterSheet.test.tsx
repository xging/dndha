import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterSheet } from './CharacterSheet'

afterEach(cleanup)

function makeHero() {
  return {
    ...createCharacterRecord({
      name: 'Lyra',
      speciesId: 'elf',
      classId: 'fighter',
      backgroundId: 'soldier',
      level: 3,
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
      maxHp: 28,
    }),
    currentHp: 20,
    features: [
      {
        id: 'second-wind',
        source: 'class' as const,
        name: 'Second Wind',
        description: 'Regain HP as a bonus action.',
        usesRemaining: 1,
        maxUses: 1,
        recharge: 'short' as const,
      },
    ],
  }
}

describe('CharacterSheet', () => {
  it('updates HP, death saves, feature uses, and autosaves to the repository', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Decrease HP by 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Death save success 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Use Second Wind' }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    const persisted = await repo.get(hero.id)
    expect(persisted?.currentHp).toBe(15)
    expect(persisted?.deathSavesSuccesses).toBe(1)
    expect(persisted?.features[0].usesRemaining).toBe(0)
  })

  it('opens the InfoPanel when an ability score is clicked', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /^STR\b/ }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Strength')
    expect(dialog).toHaveTextContent('Athletics')

    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
