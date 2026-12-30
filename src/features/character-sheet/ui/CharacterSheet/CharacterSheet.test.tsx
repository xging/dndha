import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { deleteFromLibrary, listLibrary, saveToLibrary } from '../../services/elementLibrary'
import { CharacterSheet } from './CharacterSheet'

afterEach(cleanup)

const makeHero = () => {
  return {
    ...createCharacterRecord({
      name: 'Lyra',
      speciesId: 'species.elf',
      classId: 'class.fighter',
      backgroundId: 'background.soldier',
      level: 3,
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
      maxHp: 28,
    }),
    currentHp: 20,
    automationMode: 'automatic' as const,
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

  it('saves the focused score, validates it and keeps the editor open for retry', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())
    const persist = vi.spyOn(repo, 'save').mockRejectedValueOnce(new Error('Storage unavailable'))
    render(<CharacterSheet character={hero} repository={repo} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /STR\b/ }))
    const panel = within(screen.getByRole('dialog', { name: 'Strength' }))
    const input = panel.getByLabelText('Base Strength')
    input.focus()
    fireEvent.change(input, { target: { value: '31' } })
    fireEvent.click(panel.getByRole('button', { name: 'Save' }))
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(persist).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { value: '17' } })
    fireEvent.click(panel.getByRole('button', { name: 'Save' }))
    expect(await panel.findByRole('alert')).toHaveTextContent('Storage unavailable')
    expect(input).toHaveValue(17)
    fireEvent.click(panel.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect((await repo.get(hero.id))?.abilities.str).toBe(17)
  })

  it.each([undefined, 20])('shows only the applied equipment gain with override %s', (override) => {
    const hero = makeHero()
    hero.abilities.str = 29
    if (override !== undefined) hero.abilityOverrides.str = override
    hero.inventory = [{ id: 'ring', catalogItemId: null, customName: 'Strong Ring', description: null,
      quantity: 1, slotIndex: 0, customTraits: { bonuses: { str: 2 } } }]
    hero.equipment.slots['ring-1'] = 'ring'
    render(<CharacterSheet character={hero} repository={new InMemoryCharacterRepository()} onBack={vi.fn()} />)
    {
      const tile = within(screen.getByLabelText('Ability scores')).getByRole('button', { name: /STR/ })
      if (override === undefined) expect(tile).toHaveTextContent('30 (+1)')
      else {
        expect(tile).toHaveTextContent('20')
        expect(within(tile).queryByTitle('Equipment bonus')).toBeNull()
      }
    }
  })

  it('shows the campaign line only for characters outside the base rules', () => {
    const renderWithCampaign = (campaignId: string, campaignName: string) => {
      const character = createCharacterRecord({
        name: 'Bryn',
        speciesId: 'human',
        classId: 'fighter',
        backgroundId: 'soldier',
        abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 10 },
        maxHp: 12,
        campaignId,
        campaignName,
        campaignVersion: 1,
      })
      render(
        <CharacterSheet
          character={character}
          repository={new InMemoryCharacterRepository()}
          onBack={vi.fn()}
        />,
      )
    }

    renderWithCampaign('base-5e-2024', 'Base 5e 2024')
    expect(screen.queryByText(/^Campaign:/)).not.toBeInTheDocument()
    cleanup()
    renderWithCampaign('heroic-start', 'Heroic Start')
    expect(screen.getByText('Campaign: Heroic Start v1')).toBeInTheDocument()
  })

  it('updates HP, death saves, feature uses, and autosaves to the repository', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Decrease HP by 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit Hit Points' }))
    fireEvent.click(screen.getByRole('button', { name: 'Death save success 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    fireEvent.click(screen.getByRole('button', { name: /^Second Wind/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Use Second Wind' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))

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
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /STR\b/ }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Strength')
    expect(dialog).toHaveTextContent('Атлетика')

    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('manages spells, preparation, slots, and hides Spellbook for non-casters', async () => {
    const repo = new InMemoryCharacterRepository()
    const fighter = await repo.save(makeHero())

    const fighterView = render(
      <CharacterSheet
        character={fighter}
        repository={repo}
        onBack={vi.fn()}
      />,
    )
    expect(screen.queryByRole('region', { name: 'Spellbook' })).not.toBeInTheDocument()
    fighterView.unmount()

    const wizard = await repo.save({
      ...createCharacterRecord({
        name: 'Mira',
        speciesId: 'species.elf',
        classId: 'class.wizard',
        backgroundId: 'background.sage',
        level: 3,
        abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 12, cha: 10 },
        maxHp: 20,
      }),
    })

    render(
      <CharacterSheet
        character={wizard}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add spell' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Волшебная стрела' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    fireEvent.click(screen.getByRole('button', { name: /^Волшебная стрела/ }))
    fireEvent.click(screen.getByLabelText('Prepared'))
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    fireEvent.click(screen.getByRole('button', { name: 'Spell mechanics' }))
    fireEvent.click(screen.getByRole('button', { name: /^Use 1-level spell slot/ }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    const persisted = await repo.get(wizard.id)
    expect(persisted?.spells).toContainEqual({ spellId: 'spell.spell-025', prepared: true })
    expect(persisted?.spellSlotOverrides?.['0']).toBe(1)
  })

  it('confirms removal of a character spell without changing its library original', async () => {
    const repo = new InMemoryCharacterRepository()
    const original = {
      id: 'removal-test-spell', name: 'Library Lantern', category: 'spell' as const,
      source: { kind: 'custom' as const, id: 'player', name: 'My content' },
    }
    expect(saveToLibrary(original)).toBe(true)
    const hero = await repo.save({
      ...makeHero(), elements: [{ definition: { ...original, name: 'Personal Lantern' }, used: 0 }],
      concentrationSpellId: original.id,
    })
    render(<CharacterSheet character={hero} repository={repo} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Personal Lantern' }))
    expect(screen.queryByRole('dialog', { name: 'Personal Lantern' })).toBeNull()
    const confirmation = within(screen.getByRole('dialog', { name: 'Confirm removing Personal Lantern' }))
    fireEvent.click(confirmation.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: /^Personal Lantern/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Personal Lantern' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Confirm removing Personal Lantern' }))
      .getByRole('button', { name: 'Confirm removal' }))
    await waitFor(async () => expect(await repo.get(hero.id)).toMatchObject({ elements: [], concentrationSpellId: null }))
    expect(listLibrary().find((item) => item.id === original.id)?.name).toBe('Library Lantern')
    deleteFromLibrary(original.id)
  })

  it('keeps legacy preset skills non-removable while allowing a custom skill to be edited', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save({
      ...makeHero(), elements: [{
        definition: { id: 'test-skill', name: 'Stargazing', category: 'skill' as const,
          source: { kind: 'custom' as const, id: 'player', name: 'My content' } }, used: 0,
      }],
    })
    render(<CharacterSheet character={hero} repository={repo} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    expect(screen.queryByRole('button', { name: 'Remove Атлетика' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Stargazing/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit Stargazing' }))
    expect(screen.getByRole('button', { name: 'Close details' })).toHaveFocus()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Star Lore' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save item' }))
    await waitFor(async () => expect((await repo.get(hero.id))?.elements?.[0].definition.name).toBe('Star Lore'))
  })

  it('adds inventory items, currency and equips compatible armor', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Inventory' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Chain Mail' }))
    fireEvent.change(screen.getByRole('spinbutton', { name: 'GP currency' }), {
      target: { value: '25' },
    })

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    let persisted = await repo.get(hero.id)
    expect(persisted?.inventory).toHaveLength(1)
    expect(persisted?.currency.gp).toBe(25)

    fireEvent.click(screen.getByRole('button', { name: /Chain Mail, slot 1/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Equip Chain Mail' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    persisted = await repo.get(hero.id)
    expect(persisted?.equipment.slots.chest).toBe(persisted?.inventory[0].id)
  })

  it('autosaves character detail notes', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Edit Notes' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Backstory' }), {
      target: { value: 'Lyra guarded the northern roads.' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Ideals' }), {
      target: { value: 'Duty before glory.' },
    })

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    const persisted = await repo.get(hero.id)
    expect(persisted?.notes.backstory).toBe('Lyra guarded the northern roads.')
    expect(persisted?.notes.ideals).toBe('Duty before glory.')
  })

  it('previews and applies Short Rest and Long Rest', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save({
      ...makeHero(),
      hitDiceUsed: 1,
      spellSlotOverrides: { '0': 1 },
    })

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rest' }))
    fireEvent.click(screen.getByRole('button', { name: 'Short Rest' }))
    expect(screen.getByRole('dialog', { name: 'Short Rest' })).toHaveTextContent('Hit Dice spent')
    fireEvent.click(screen.getByRole('button', { name: 'Take Short Rest' }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    let persisted = await repo.get(hero.id)
    expect(persisted?.hitDiceUsed).toBe(2)

    fireEvent.click(screen.getByRole('button', { name: 'Rest' }))
    fireEvent.click(screen.getByRole('button', { name: 'Long Rest' }))
    expect(screen.getByRole('dialog', { name: 'Long Rest' })).toHaveTextContent('Spell slots restored')
    fireEvent.click(screen.getByRole('button', { name: 'Take Long Rest' }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    persisted = await repo.get(hero.id)
    expect(persisted?.currentHp).toBe(persisted?.maxHp)
    expect(persisted?.hitDiceUsed).toBe(0)
    expect(persisted?.spellSlotOverrides).toBeNull()
  })

  it('levels up with an ASI and recalculates HP', async () => {
    const repo = new InMemoryCharacterRepository()
    const hero = await repo.save(makeHero())

    render(
      <CharacterSheet
        character={hero}
        repository={repo}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Level and experience' }))
    fireEvent.click(screen.getByRole('button', { name: 'Level Up' }))
    expect(screen.getByRole('dialog', { name: 'Level Up' })).toHaveTextContent('Level 4')
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Level Up' }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })

    const persisted = await repo.get(hero.id)
    expect(persisted?.level).toBe(4)
    expect(persisted?.abilities.str).toBe(18)
    expect(persisted?.maxHp).toBeGreaterThan(hero.maxHp)
  })
})
