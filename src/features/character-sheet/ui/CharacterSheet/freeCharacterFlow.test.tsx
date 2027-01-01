import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord, type CharacterRecord, type InventoryItemRecord } from '../../domain/character'
import { setLocale } from '../../i18n/useI18n'
import { IndexedDbCharacterRepository, InMemoryCharacterRepository } from '../../services/characterRepository'
import { listLibrary, saveToLibrary } from '../../services/elementLibrary'
import { CharacterCreator } from '../CharacterCreator/CharacterCreator'
import { CharacterSheet } from './CharacterSheet'
import { GameCatalog } from './catalog/GameCatalog'
import type { GameRulesPreset } from '../../domain/gameContent'

afterEach(() => {
  cleanup()
  setLocale('en')
  localStorage.clear()
  vi.restoreAllMocks()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const fill = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name, { exact: true }), { target: { value } })
const commitNumber = (name: string, value: string) => {
  fill(name, value)
  fireEvent.blur(screen.getByLabelText(name, { exact: true }))
}

const freeCharacter = () => {
  return createCharacterRecord({
    name: 'Vela', ruleset: 'free', speciesId: '', classId: 'class.wizard', backgroundId: '',
    abilities: { str: 14, dex: 0, con: 12, int: 32, wis: -5, cha: 10 }, level: 25, maxHp: 10,
  })
}

describe('Free characters', () => {
  it('uses the supplied game system options in the catalog and custom editor', () => {
    const preset: GameRulesPreset = {
      id: 'my-game', name: 'My game',
      items: [{
        id: 'tide', name: 'Tide', category: 'spell',
        source: { kind: 'preset', id: 'my-game', name: 'My game' },
        classIds: ['arcanist'], speciesIds: ['moonborn'],
      }],
      recoveryEvents: [], restEvents: { short: 'pause', long: 'rest' },
    }
    render(<GameCatalog character={{ ...freeCharacter(), classId: 'arcanist', speciesId: 'moonborn' }} preset={preset} characterItems={[]}
      suggestedSpellIds={new Set()} classes={[{ id: 'arcanist', name: 'Arcanist' }]}
      species={[{ id: 'moonborn', name: 'Moonborn' }]} updateCharacter={vi.fn()} />)
    fireEvent.click(screen.getByText('Filters and settings'))
    fill('Class', 'arcanist')
    fill('Race', 'moonborn')
    expect(button('Add Tide')).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Wizard' })).toBeNull()
    click('Create your own')
    fireEvent.click(screen.getByText('More options'))
    fill('Class Association', 'specific')
    fill('Race Association', 'specific')
    expect(screen.getByRole('checkbox', { name: 'Arcanist' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Moonborn' })).toBeInTheDocument()
  })

  it('stages multiple catalog choices across searches until they are confirmed', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Select multiple')
    click('Select Огненный снаряд')
    click('Select Свет')
    fill('Search by name', 'Волшебная стрела')
    click('Select Волшебная стрела')
    expect(screen.getByText('Selected: 3')).toBeInTheDocument()
    expect((await repository.get(hero.id))?.spells).toEqual([])
    click('Add selected')
    click('Close details')
    await waitFor(async () => expect((await repository.get(hero.id))?.spells).toEqual([
      { spellId: 'spell.spell-156', prepared: false },
      { spellId: 'spell.spell-315', prepared: false },
      { spellId: 'spell.spell-025', prepared: false },
    ]))
  })

  it('discards staged choices when cancelled or when the catalog closes', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Select multiple')
    click('Select Огненный снаряд')
    click('Cancel selection')
    expect(button('Add Огненный снаряд')).toBeInTheDocument()
    click('Select multiple')
    click('Select Свет')
    click('Close details')
    expect((await repository.get(hero.id))?.spells).toEqual([])
    click('+ Add spell')
    expect(button('Add Свет')).toBeInTheDocument()
  })

  it('keeps a custom item in the library but not on the character when a bulk selection is cancelled', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Select multiple')
    click('Create your own')
    fill('Name', 'Moon Lantern')
    click('Save item')
    expect(screen.getByText('Selected: 1')).toBeInTheDocument()
    click('Cancel selection')
    expect(button('Add Moon Lantern')).toBeInTheDocument()
    expect(listLibrary().map((item) => item.name)).toContain('Moon Lantern')
    expect((await repository.get(hero.id))?.elements ?? []).toEqual([])
  })

  it('keeps a custom item draft when the library cannot be read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem('universal-element-library', '{broken')
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not read or update My content')
    click('Create your own')
    fill('Name', 'Moon Lantern')
    click('Save item')
    expect(screen.getByLabelText('Name')).toHaveValue('Moon Lantern')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not read or update My content')
    expect(localStorage.getItem('universal-element-library')).toBe('{broken')
    expect((await repository.get(hero.id))?.elements ?? []).toEqual([])
  })

  it('does not remove a character item if deleting its library copy fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const item = {
      id: 'library-delete-test', name: 'Moon Lantern', category: 'spell' as const,
      source: { kind: 'custom' as const, id: 'player', name: 'My content' },
    }
    expect(saveToLibrary(item)).toBe(true)
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({ ...freeCharacter(), elements: [{ definition: item, used: 0 }] })
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    fireEvent.click(screen.getByText('Moon Lantern', { selector: 'span.catalog-name' }))
    click('Delete Moon Lantern')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })
    click('Confirm deleting Moon Lantern')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not read or update My content')
    expect((await repository.get(hero.id))?.elements?.[0].definition.id).toBe(item.id)
    expect(listLibrary().some((entry) => entry.id === item.id)).toBe(true)
  })

  it('stores custom upgrades independently from character-level scaling', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Create your own')
    fill('Name', 'Starfall')
    fill('Level', '3')
    fireEvent.click(screen.getByText('Upgrades and scaling'))
    click('Add upgrade')
    const upgrade = within(screen.getByRole('group', { name: 'Custom upgrades 1' }))
    fireEvent.change(upgrade.getByLabelText('Upgrade level'), { target: { value: '2' } })
    fireEvent.change(upgrade.getByLabelText('Damage'), { target: { value: '4d8' } })
    fireEvent.change(upgrade.getByLabelText('Custom properties'), { target: { value: 'Silver light' } })
    click('Add scaling entry')
    const scaling = within(screen.getByRole('group', { name: 'Character-level scaling 1' }))
    fireEvent.change(scaling.getByLabelText('Character level'), { target: { value: '26' } })
    fireEvent.change(scaling.getByLabelText('Damage'), { target: { value: '5d8' } })
    click('Save item')
    click('Close details')
    click(/^Starfall/)
    fireEvent.change(screen.getByLabelText('Upgrade for Starfall'), { target: { value: '2' } })
    expect(screen.getByText('4d8')).toBeInTheDocument()
    expect(screen.queryByText('5d8')).toBeNull()
    click('Close details')
    click('Level and experience')
    commitNumber('Level', '26')
    click('Close details')
    click(/^Starfall/)
    expect(screen.getByText('5d8')).toBeInTheDocument()
    expect(screen.getByText('4d8')).toBeInTheDocument()
    await waitFor(async () => expect((await repository.get(hero.id))?.elements?.[0]).toMatchObject({
      upgradeLevel: 2,
      definition: {
        properties: [{ name: 'Level', value: '3' }],
        upgrades: [{ level: 2, damage: '4d8', custom: 'Silver light' }],
        scaling: [{ level: 26, damage: '5d8' }],
      },
    }))
    view.unmount()
    const saved = (await repository.get(hero.id))!
    render(<CharacterSheet character={saved} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click(/^Starfall/)
    expect(screen.getByLabelText('Upgrade for Starfall')).toHaveValue('2')
    expect(screen.getByText('5d8')).toBeInTheDocument()
  })

  it('preserves a character copy when its library definition changes', async () => {
    const repository = new InMemoryCharacterRepository()
    const item = {
      id: 'my-spell', name: 'Moon Lantern', category: 'spell' as const,
      source: { kind: 'custom' as const, id: 'player', name: 'My content' }, updatedAt: 1,
    }
    expect(saveToLibrary(item)).toBe(true)
    const hero = await repository.save({
      ...freeCharacter(), elements: [{ definition: { ...item, name: 'Personal Lantern' }, used: 0 }],
    })
    expect(saveToLibrary({ ...item, name: 'New library name', updatedAt: 2 })).toBe(true)
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    let catalog = within(screen.getByRole('dialog', { name: 'Manage Spells' }))
    expect(catalog.getByRole('button', { name: 'Remove Personal Lantern' })).toBeInTheDocument()
    fireEvent.click(catalog.getByRole('button', { name: 'Edit Personal Lantern' }))
    fill('Name', 'My Lantern')
    click('Save item')
    await waitFor(async () => expect((await repository.get(hero.id))?.elements?.[0].definition.name).toBe('My Lantern'))
    expect(listLibrary()[0].name).toBe('New library name')
    view.unmount()

    const saved = (await repository.get(hero.id))!
    render(<CharacterSheet character={saved} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    catalog = within(screen.getByRole('dialog', { name: 'Manage Spells' }))
    fireEvent.click(catalog.getByRole('button', { name: 'Remove My Lantern' }))
    fireEvent.click(catalog.getByRole('button', { name: 'Confirm removing My Lantern' }))
    expect(catalog.getByRole('button', { name: 'Add New library name' })).toBeInTheDocument()
  })

  it('localizes the catalog guidance and recommendation reasons', async () => {
    setLocale('ru')
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Заклинания' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Добавить заклинание' }))
    expect(screen.getByRole('dialog', { name: 'Список заклинаний' })).toBeInTheDocument()
    expect(screen.getByText('Фильтры и настройки')).toBeInTheDocument()
    expect(screen.getAllByText('Для класса Волшебник').length).toBeGreaterThan(0)
    expect(screen.queryByText('Suggested for your class')).toBeNull()
  })

  it('keeps recommendations compact, avoids duplicates, and lets the user recover from empty search results', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    const { container } = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')

    const recommended = container.querySelector<HTMLElement>('.catalog-recommended')!
    expect(within(recommended).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: 'Add Огненный снаряд' })).toHaveLength(1)
    fireEvent.click(within(recommended).getByRole('button', { name: /Show all .* recommendations/ }))
    expect(within(recommended).getAllByRole('listitem').length).toBeGreaterThan(3)
    expect(screen.getAllByRole('button', { name: 'Add Огненный снаряд' })).toHaveLength(1)
    fireEvent.click(within(recommended).getByRole('button', { name: 'Show fewer recommendations' }))
    click('Add Огненный снаряд')
    expect(within(screen.getByRole('dialog', { name: 'Manage Spells' }))
      .getByRole('button', { name: 'Remove Огненный снаряд' })).toBeInTheDocument()

    fill('Search by name', 'Мистический заряд')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Only suggested for this character' }))
    expect(screen.queryByRole('button', { name: 'Add Мистический заряд' })).toBeNull()
    click('Clear filters')
    expect(button('Add Мистический заряд')).toBeInTheDocument()
  })

  it('filters spells by another class without changing the character or hiding its spells as suggestions', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')

    expect(button('Add Огненный снаряд')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Filters and settings'))
    fill('Class', 'class.cleric')
    expect(screen.getByRole('checkbox', { name: 'Only suggested for this character' })).not.toBeChecked()
    expect(button('Add Благословение')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Огненный снаряд' })).toBeNull()
    click('Add Благословение')
    click('Close details')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      classId: 'class.wizard', spells: expect.arrayContaining([expect.objectContaining({ spellId: 'spell.spell-009' })]),
    }))
  })

  it('combines class and spell level filters, including cantrips', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    fireEvent.click(screen.getByText('Filters and settings'))
    fill('Class', 'class.wizard')
    fill('Level', '0')
    expect(button('Add Огненный снаряд')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Волшебная стрела' })).toBeNull()
    fill('Level', '1')
    expect(button('Add Волшебная стрела')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Огненный снаряд' })).toBeNull()
  })

  it('offers features from another class through the same class filter', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    click('+ Add ability')

    fireEvent.click(screen.getByText('Filters and settings'))
    fill('Class', 'class.fighter')
    expect(button('Add Второе дыхание')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Магическое восстановление' })).toBeNull()
    click('Add Второе дыхание')
    click('Close details')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      classId: 'class.wizard', features: expect.arrayContaining([expect.objectContaining({ id: 'feature.class.fighter.level-1.2' })]),
    }))
  })

  it('keeps custom associations available in the optional form settings', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Create your own')
    fill('Name', 'Star Path')
    fireEvent.click(screen.getByText('More options'))
    fill('Recommended character level', '30')
    fill('Class Association', 'specific')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Волшебник' }))
    fill('Race Association', 'specific')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Эльф' }))
    click('Save item')
    click('Close details')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      elements: [expect.objectContaining({ definition: expect.objectContaining({
        name: 'Star Path', classIds: ['class.wizard'], raceIds: ['species.elf'], recommendedLevel: 30,
      }) })],
    }))
  })

  it('creates and edits a Free character through the creator without D&D limits', async () => {
    const repository = new InMemoryCharacterRepository()
    const save = vi.fn(async (record: CharacterRecord) => { await repository.save(record) })
    const view = render(<CharacterCreator onSave={save} onCancel={vi.fn()} />)
    expect(screen.getByRole('radio', { name: 'D&D 5e 2024' })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: 'Free' }))
    fill('Character Name', 'Vela')
    click('Class: None')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Class' })).getByRole('button', { name: 'Custom' }))
    fill('Custom Class', 'Warden')
    fill('Level', '25')
    click('Subclass: None')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Subclass' })).getByRole('button', { name: 'Custom' }))
    fill('Custom Subclass', 'Moon Warden')
    click('Create Character')

    await waitFor(async () => expect(await repository.list()).toHaveLength(1))
    const [created] = await repository.list()
    expect(created).toMatchObject({
      ruleset: 'free', classId: '', level: 25, maxHp: 0, setup: { hpUnset: true },
      free: { customProfile: { classId: 'Warden', subclassId: 'Moon Warden' } }, inventory: [],
    })
    expect(created.features).toEqual([])
    expect(created.spells).toEqual([])
    view.unmount()

    render(<CharacterCreator existing={created} onSave={save} onCancel={vi.fn()} />)
    expect(screen.queryByRole('group', { name: 'Character mode' })).toBeNull()
    expect(screen.getByLabelText('Custom Class')).toHaveValue('Warden')
    click('Class: Warden')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Class' })).getByRole('button', { name: 'Волшебник' }))
    click('Save Changes')
    await waitFor(async () => expect(await repository.get(created.id)).toMatchObject({
      ruleset: 'free', classId: 'class.wizard', free: { customProfile: {}, profileLabels: { classId: 'Волшебник' } },
    }))
  })

  it('applies and removes item bonuses across tabs and highlights the equipped ability bonus', async () => {
    const sword: InventoryItemRecord = {
      id: 'sword', catalogItemId: null, customName: 'Star Sword', description: null, quantity: 1, slotIndex: 0,
      customEquipType: 'weapon', customTraits: { minLevel: 100, bonuses: { str: 1, initiative: 2 } },
    }
    const ring: InventoryItemRecord = {
      id: 'ring', catalogItemId: null, customName: 'Star Ring', description: null, quantity: 1, slotIndex: 1,
      customTraits: { bonuses: { initiative: -1 } },
    }
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({
      ...freeCharacter(), initiativeBonusOverride: -4, inventory: [sword, ring], equipment: { slots: { 'ring-1': ring.id } },
    })
    const onBack = vi.fn()
    render(<CharacterSheet character={hero} repository={repository} onBack={onBack} />)
    const combat = screen.getByRole('group', { name: 'Hit Points' })
    expect(within(combat).getByRole('button', { name: 'Decrease HP by 5' })).toBeInTheDocument()
    click('Edit Hit Points')
    expect(button('Heal')).toBeInTheDocument()
    click('Close details')
    const strength = (score: number) => screen.getByRole('button', { name: new RegExp(`STR.*${score}`) })
    expect(strength(14)).toBeInTheDocument()
    click('Main Hand: Empty')
    click('Star Sword')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    fireEvent.click(strength(15))
    const fullAbility = screen.getByRole('dialog', { name: 'Strength' })
    expect(fullAbility).toHaveTextContent('Star Sword')
    expect(screen.getByLabelText('Base Strength')).toHaveValue(14)
    expect(screen.getByLabelText('Strength Modifier')).toHaveValue(2)
    expect(strength(15)).toHaveTextContent('(+1)')
    commitNumber('Strength Modifier', '4')
    expect(screen.queryByRole('button', { name: /roll/i })).toBeNull()
    click('Close details')
    expect(screen.queryByText('Initiative')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('Spell mechanics')
    fireEvent.click(screen.getByRole('button', { name: /^Spell Attack/ }))
    expect(screen.queryByRole('button', { name: /roll/i })).toBeNull()
    click('Close details')

    fireEvent.click(screen.getByRole('tab', { name: 'Character' }))
    expect(strength(15)).toHaveTextContent('(+1)')
    const summary = screen.getByRole('banner', { name: 'Character summary' })
    expect(within(summary).getByRole('group', { name: 'Hit Points' })).toBeInTheDocument()
    const tabs = screen.getByRole('tablist', { name: 'Character sheet sections' })
    expect(within(tabs).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Character', 'Spells', 'Skills', 'Inventory'])
    expect(screen.getByAltText('Default character silhouette')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /STR 15/ }))
    const ability = screen.getByRole('dialog', { name: 'Strength' })
    expect(ability).toHaveTextContent('Star Sword')
    expect(screen.queryByRole('button', { name: /roll/i })).toBeNull()
    click('Close details')
    click('Main Hand: Star Sword')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Apply bonuses while equipped' }))
    click('Close Star Sword')
    expect(strength(14)).not.toHaveTextContent('(+1)')
    click('Main Hand: Star Sword')
    click('Unequip')
    expect(screen.getByRole('button', { name: /STR 14/ })).toBeInTheDocument()

    click('Back to characters')
    await waitFor(() => expect(onBack).toHaveBeenCalledOnce())
    expect(await repository.get(hero.id)).toMatchObject({
      abilities: { str: 14 }, equipment: { slots: { 'ring-1': ring.id } },
      free: { abilityModifiers: { str: 4 } }, initiativeBonusOverride: -4,
    })
    expect((await repository.get(hero.id))?.equipment.slots['main-hand']).toBeUndefined()
  })

  it('updates calculated modifiers with ability scores and preserves explicit Free overrides', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /\+2\s*STR 14/ }))
    expect(screen.getByLabelText('Strength Modifier')).toHaveValue(2)
    commitNumber('Base Strength', '18')
    expect(screen.getByLabelText('Strength Modifier')).toHaveValue(4)
    commitNumber('Strength Modifier', '-1')
    commitNumber('Base Strength', '20')
    expect(screen.getByLabelText('Strength Modifier')).toHaveValue(-1)
    commitNumber('Strength Modifier', '')
    expect(screen.getByLabelText('Strength Modifier')).toHaveValue(5)
    click('Close details')
    expect(screen.getByRole('button', { name: /\+5\s*STR 20/ })).toBeInTheDocument()
    click('Back to characters')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({ abilities: { str: 20 } }))
    view.unmount()
    const saved = await repository.get(hero.id)
    if (!saved) throw new Error('Missing saved character')
    render(<CharacterSheet character={saved} repository={repository} onBack={vi.fn()} />)
    expect(screen.getByRole('button', { name: /\+5\s*STR 20/ })).toBeInTheDocument()
  })

  it('updates the calculated modifier when equipment changes the total score', async () => {
    const ring: InventoryItemRecord = {
      id: 'ring', catalogItemId: null, customName: 'Strength Ring', description: null, quantity: 1, slotIndex: 0,
      customTraits: { bonuses: { str: 2 } },
    }
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({
      ...freeCharacter(), inventory: [ring], equipment: { slots: { 'ring-1': ring.id } },
    })
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    expect(screen.getByRole('button', { name: /\+3\s*STR 16/ })).toBeInTheDocument()
    click('Ring 1: Strength Ring')
    click('Unequip')
    expect(screen.getByRole('button', { name: /\+2\s*STR 14/ })).toBeInTheDocument()
  })

  it('keeps catalog choices and custom entries in IndexedDB and duplicates their state', async () => {
    const database = `free-character-flow-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save(freeCharacter())
    const onBack = vi.fn()
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={onBack} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    click('+ Add ability')
    click('Add Магическое восстановление')
    click('Create your own')
    fill('Name', 'Second Breath')
    fill('Description', 'A moment of calm.')
    fireEvent.click(screen.getByText('Usage rules'))
    fill('Usage limit', '2')
    fill('Cost resource', 'focus')
    fill('Cost amount', '1')
    click('Save item')
    click('Close details')
    click('Manage Resources')
    click('Add Resource')
    fill('Resource Name', 'Focus')
    fill('Maximum', '3')
    click('Save Resource')
    click('Close details')
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Create your own')
    fill('Name', 'Silver Path')
    fill('Description', 'A trail of silver light.')
    fill('Level', '12')
    click('Save item')

    fill('Search by name', 'Мистический заряд')
    expect(button('Add Мистический заряд')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Only suggested for this character' }))
    expect(screen.queryByRole('button', { name: 'Add Мистический заряд' })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Only suggested for this character' }))
    click('Add Мистический заряд')
    click('Close details')
    expect(screen.getByRole('button', { name: /^Silver Path/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    // Spending the ability also spends the Focus it costs.
    click(/^Second Breath/)
    click('Use Second Breath')
    click('Close details')

    click('+ Add ability')
    click('Edit Second Breath')
    fill('Name', 'Third Breath')
    click('Save item')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Manage Abilities' }))
      .getByRole('button', { name: 'Remove Third Breath' }))
    click('Add Second Breath')
    click('Close details')
    click('Edit character')
    click('Class: Волшебник')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Class' })).getByRole('button', { name: 'Жрец' }))
    fill('Level', '26')
    click('Save Changes')
    click('Back to characters')
    await waitFor(() => expect(onBack).toHaveBeenCalledOnce())
    view.unmount()

    const reopened = new IndexedDbCharacterRepository(database)
    const saved = await reopened.get(hero.id)
    const duplicate = await reopened.duplicate(hero.id, 'Second Vela')
    expect(duplicate?.id).not.toBe(hero.id)
    expect(duplicate).toMatchObject({
      ruleset: 'free', free: saved?.free, features: saved?.features, spells: saved?.spells, elements: saved?.elements,
    })
    expect(saved).toMatchObject({ classId: 'class.cleric', level: 26, free: { resources: [{ name: 'Focus', current: 2, max: 3 }] } })
    expect(saved?.features).toEqual([expect.objectContaining({ id: 'feature.class.wizard.level-1.3' })])
    expect(saved?.spells).toEqual([expect.objectContaining({ spellId: 'spell.spell-126' })])
    expect(saved?.elements?.map(({ definition }) => definition)).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: 'spell', name: 'Silver Path', properties: [{ name: 'Level', value: '12' }] }),
      // Re-adding uses the unchanged library definition.
      expect.objectContaining({ category: 'ability', name: 'Second Breath', usage: expect.objectContaining({ limit: 2 }) }),
    ]))
  })

  it('keeps unsaved changes in the sheet after a write failure and retries them', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    vi.spyOn(repository, 'save').mockRejectedValueOnce(new Error('Storage unavailable'))
    const onBack = vi.fn()
    render(<CharacterSheet character={hero} repository={repository} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: /STR.*14/ }))
    commitNumber('Base Strength', '23')
    click('Close details')
    click('Back to characters')
    expect(await screen.findByRole('button', { name: 'Retry save' })).toHaveAttribute('title', 'Storage unavailable')
    expect(onBack).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /STR.*23/ })).toBeInTheDocument()
    click('Retry save')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))
    click('Back to characters')
    await waitFor(() => expect(onBack).toHaveBeenCalledOnce())
    expect(await repository.get(hero.id)).toMatchObject({ abilities: { str: 23 } })
  })
})
