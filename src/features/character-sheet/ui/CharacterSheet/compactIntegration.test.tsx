import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLASSES, SPECIES } from '../../compendium'
import { resolveCampaignRules } from '../../domain/campaignRules'
import { createCharacterRecord } from '../../domain/character'
import { applyCharacterProfile, emptyCharacterProfile } from '../../domain/characterProfile'
import { setLocale } from '../../i18n/useI18n'
import { IndexedDbCharacterRepository, InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterCreator } from '../CharacterCreator/CharacterCreator'
import { CharacterSheet } from './CharacterSheet'

afterEach(() => {
  cleanup()
  setLocale('en')
})

describe('compact library integration', () => {
  it('creates characters for every class and species with original IDs', async () => {
    const rules = resolveCampaignRules()
    const repository = new InMemoryCharacterRepository()
    for (let index = 0; index < CLASSES.length; index += 1) {
      const cls = CLASSES[index]
      const species = SPECIES[index % SPECIES.length]
      const character = applyCharacterProfile({
        name: `Hero ${index}`, ruleset: 'dnd-5e-2024', level: 1, automationMode: 'automatic',
        choices: { classId: cls.id, speciesId: species.id, backgroundId: 'background.acolyte', subclassId: '' },
        custom: {}, details: emptyCharacterProfile(),
      }, rules)
      expect(character.classId).toBe(cls.id)
      expect(character.speciesId).toBe(species.id)
      expect(character.features.length).toBeGreaterThan(0)
      expect(character.features.every((feature) => feature.id.startsWith(`feature.${cls.id}.`))).toBe(true)
      expect((await repository.save(character)).id).toBe(character.id)
    }
  })

  it('creates a character through the existing form with the chosen subclass', async () => {
    const onSave = vi.fn(async () => {})
    render(<CharacterCreator onSave={onSave} onCancel={vi.fn()} />)
    const fill = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } })
    fill('Character Name', 'Mira')
    fireEvent.click(screen.getByRole('radio', { name: 'Automatic (with confirmation)' }))
    fill('Level', '3')
    const choose = (label: string, value: string) => {
      fireEvent.click(screen.getByRole('button', { name: `${label}: None` }))
      fireEvent.click(within(screen.getByRole('dialog', { name: `Choose ${label}` })).getByRole('button', { name: value }))
    }
    choose('Class', 'Волшебник')
    choose('Species', 'Эльф')
    choose('Background', 'Прислужник')
    choose('Subclass', 'Воплотитель')
    fireEvent.click(screen.getByRole('button', { name: 'Create Character' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      classId: 'class.wizard', speciesId: 'species.elf', subclassId: 'subclass.wizard.1',
      features: expect.arrayContaining([expect.objectContaining({ id: 'subclass.wizard.1.feature.1' })]),
    })))
  })

  it('shows a compact spell and preserves always-prepared and manual state after reload', async () => {
    const database = `compact-integration-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save({
      ...createCharacterRecord({
        name: 'Iris', classId: 'class.warlock', speciesId: 'species.elf', backgroundId: 'background.acolyte',
        abilities: { str: 10, dex: 12, con: 12, int: 10, wis: 10, cha: 16 }, maxHp: 10,
      }),
      abilityOverrides: { cha: 18 },
      spells: [{ spellId: 'spell.spell-001', prepared: false }],
      resources: [{ id: 'custom-resource', name: 'Custom', max: 4, current: 2 }],
    })
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    fireEvent.click(screen.getByRole('button', { name: /^Адское возмездие/ }))
    expect(screen.getByText('Content requires source review.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Always prepared' }))
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      automationMode: 'manual', abilityOverrides: { cha: 18 }, maxHp: 10,
      resources: [{ id: 'custom-resource', current: 2, max: 4 }],
      spells: [{ spellId: 'spell.spell-001', alwaysPrepared: true }],
    }))
    view.unmount()
    expect((await new IndexedDbCharacterRepository(database).get(hero.id))?.spells[0].alwaysPrepared).toBe(true)
  })

  it('lets the player add and track a class resource without executing its formula', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(createCharacterRecord({
      name: 'Fighter', classId: 'class.fighter', speciesId: 'species.elf', backgroundId: 'background.acolyte',
      abilities: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10 }, maxHp: 10,
    }))
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    fireEvent.click(screen.getByRole('button', { name: 'Manage Resources' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Второе дыхание' }))
    expect(screen.getByText('Reference maximum: 2. Verify against your table; not applied automatically.')).toBeInTheDocument()
    expect(screen.getByLabelText('Maximum')).toHaveValue(null)
    fireEvent.change(screen.getByLabelText('Maximum'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Resource' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Manage Resources' }))
      .getByRole('button', { name: 'Decrease Второе дыхание' }))
    await waitFor(async () => expect((await repository.get(hero.id))?.resources).toContainEqual({
      id: 'resource.fighter.second_wind', name: 'Второе дыхание', current: 2, max: 3,
    }))
  })

  it('keeps an explicit ability override separate through base edits, mode changes, and reload', async () => {
    const database = `compact-overrides-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save(createCharacterRecord({
      name: 'Rin', classId: 'class.fighter', speciesId: 'species.elf', backgroundId: 'background.soldier',
      abilities: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10 }, maxHp: 10,
    }))
    const change = (label: string, value: string) => {
      const input = screen.getByLabelText(label, { exact: true })
      fireEvent.change(input, { target: { value } })
      fireEvent.blur(input)
    }
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /STR 16/ }))
    change('Strength Override', '19')
    change('Base Strength', '17')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      abilities: { str: 17 }, abilityOverrides: { str: 19 },
    }))
    fireEvent.click(screen.getByText('Assign Ability Scores'))
    fireEvent.click(screen.getByRole('button', { name: 'Apply Scores' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    expect(screen.getByRole('button', { name: /STR 19/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Level and experience' }))
    fireEvent.change(screen.getByLabelText('Automation'), { target: { value: 'automatic' } })
    fireEvent.change(screen.getByLabelText('Automation'), { target: { value: 'manual' } })
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      abilities: { str: 15 }, abilityOverrides: { str: 19 }, automationMode: 'manual',
    }))
    view.unmount()

    const reopened = new IndexedDbCharacterRepository(database)
    const saved = (await reopened.get(hero.id))!
    render(<CharacterSheet character={saved} repository={reopened} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /STR 19/ }))
    expect(screen.getByLabelText('Base Strength')).toHaveValue(15)
    change('Strength Override', '')
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    expect(screen.getByRole('button', { name: /STR 15/ })).toBeInTheDocument()
    await waitFor(async () => expect((await reopened.get(hero.id))?.abilityOverrides.str).toBeUndefined())
  })

  it('retains a manual HP maximum while the calculated maximum advances on level-up', async () => {
    const database = `compact-hp-override-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save(createCharacterRecord({
      name: 'Rin', classId: 'class.fighter', speciesId: 'species.elf', backgroundId: 'background.soldier',
      level: 3, abilities: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10 }, maxHp: 20,
    }))
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit Hit Points' }))
    const maximum = screen.getByLabelText('Maximum HP')
    fireEvent.change(maximum, { target: { value: '25' } })
    fireEvent.blur(maximum)
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    fireEvent.click(screen.getByRole('button', { name: 'Level and experience' }))
    fireEvent.change(screen.getByLabelText('Automation'), { target: { value: 'automatic' } })
    fireEvent.click(screen.getByRole('button', { name: 'Level Up' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Level Up' }))
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      level: 4, maxHp: 25, maxHpOverride: 25, calculatedMaxHp: 27, currentHp: 20,
    }))
    view.unmount()

    const reopened = new IndexedDbCharacterRepository(database)
    const saved = (await reopened.get(hero.id))!
    render(<CharacterSheet character={saved} repository={reopened} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit Hit Points' }))
    expect(screen.getByText('Calculated maximum: 27')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Use calculated HP maximum' }))
    await waitFor(async () => expect(await reopened.get(hero.id)).toMatchObject({ maxHp: 27, currentHp: 20 }))
    expect((await reopened.get(hero.id))?.maxHpOverride).toBeUndefined()
    expect((await reopened.get(hero.id))?.calculatedMaxHp).toBeUndefined()
  })

  it('offers other feat categories without applying their mechanics automatically', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(createCharacterRecord({
      name: 'Rin', classId: 'class.fighter', speciesId: 'species.elf', backgroundId: 'background.soldier',
      level: 3, abilities: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10 }, maxHp: 20,
    }))
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Level and experience' }))
    fireEvent.click(screen.getByRole('button', { name: 'Level Up' }))
    fireEvent.click(screen.getByLabelText('Take a feat'))
    const select = screen.getByLabelText('Level up feat')
    expect(within(select).getByRole('group', { name: 'Other feats' })).toContainElement(
      select.querySelector('option[value="feat.origin.alert"]'),
    )
    expect(screen.getByText('Check feat prerequisites with your table; they are not validated automatically.')).toBeInTheDocument()
    fireEvent.change(select, { target: { value: 'feat.origin.alert' } })
    expect((await repository.get(hero.id))?.level).toBe(3)
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Level Up' }))
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      level: 4, maxHp: 20, abilities: hero.abilities,
      features: expect.arrayContaining([expect.objectContaining({ id: 'feat.origin.alert' })]),
    }))
  })
})
