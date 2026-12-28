import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord, type CharacterRecord, type InventoryItemRecord } from '../../domain/character'
import { IndexedDbCharacterRepository, InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterCreator } from '../CharacterCreator/CharacterCreator'
import { ABILITY_LABELS } from '../CharacterCreator/creatorModel'
import { CharacterSheet } from './CharacterSheet'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const button = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(button(name))
const fill = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name, { exact: true }), { target: { value } })
const commitNumber = (name: string, value: string) => {
  fill(name, value)
  fireEvent.blur(screen.getByLabelText(name, { exact: true }))
}

function freeCharacter() {
  return createCharacterRecord({
    name: 'Vela', ruleset: 'free', speciesId: '', classId: 'wizard', backgroundId: '',
    abilities: { str: 14, dex: 0, con: 12, int: 32, wis: -5, cha: 10 }, level: 25, maxHp: 10,
  })
}

describe('Free characters', () => {
  it('creates and edits a Free character through the creator without D&D limits', async () => {
    const repository = new InMemoryCharacterRepository()
    const save = vi.fn(async (record: CharacterRecord) => { await repository.save(record) })
    const view = render(<CharacterCreator onSave={save} onCancel={vi.fn()} />)
    expect(screen.getByLabelText('Character mode')).toHaveValue('dnd-5e-2024')
    fill('Character mode', 'free')
    fill('Character Name', 'Vela')
    const classSelect = screen.getByLabelText('Class', { exact: true })
    const customOption = within(classSelect).getByRole('option', { name: 'Custom' }) as HTMLOptionElement
    fireEvent.change(classSelect, { target: { value: customOption.value } })
    fill('Custom Class', 'Warden')
    fill('Class', 'wizard')
    const suggestions = screen.getByText('Wizard Suggestions', { exact: true })
    expect(suggestions.closest('details')).toHaveAttribute('open')
    click('Add Arcane Recovery')
    fill('Catalog Spell', 'magic-missile')
    click('Add Catalog Spell')
    click('Add Custom Ability')
    fill('Ability Name', 'Ward')
    click('Save Ability')
    click('Add Custom Spell')
    fill('Spell Name', 'Moon Gate')
    click('Save Spell')
    fill('Class', customOption.value)
    for (const label of Object.values(ABILITY_LABELS)) fill(label, '41')
    fill('Strength', '-3')
    fill('Level', '25')
    fill('Maximum HP', '0')
    click('Create Character')

    await waitFor(async () => expect(await repository.list()).toHaveLength(1))
    const [created] = await repository.list()
    expect(created).toMatchObject({
      ruleset: 'free', classId: '', level: 25, maxHp: 0, abilities: { str: -3, dex: 41 },
      free: { customProfile: { classId: 'Warden' } }, inventory: [],
    })
    expect(created.features.map(({ name }) => name)).toEqual(['Arcane Recovery', 'Ward'])
    expect(created.spells).toEqual([
      { spellId: 'magic-missile', prepared: false },
      expect.objectContaining({ custom: { name: 'Moon Gate', description: '', level: null } }),
    ])
    view.unmount()

    render(<CharacterCreator existing={created} onSave={save} onCancel={vi.fn()} />)
    expect(screen.queryByLabelText('Character mode')).toBeNull()
    expect(screen.getByLabelText('Custom Class')).toHaveValue('Warden')
    fill('Class', 'wizard')
    click('Save Changes')
    await waitFor(async () => expect(await repository.get(created.id)).toMatchObject({
      ruleset: 'free', classId: 'wizard', free: { customProfile: {}, profileLabels: { classId: 'Wizard' } },
    }))
  })

  it('applies and removes item bonuses in both views and rolls with the displayed bonuses', async () => {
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
      ...freeCharacter(), inventory: [sword, ring], equipment: { slots: { 'ring-1': ring.id } },
    })
    const onBack = vi.fn()
    render(<CharacterSheet character={hero} repository={repository} onBack={onBack} onEdit={vi.fn()} />)
    const combat = screen.getByRole('region', { name: 'Combat overview' })
    expect(within(combat).getByRole('button', { name: 'Decrease HP by 5' })).toBeInTheDocument()
    expect(within(combat).getByRole('button', { name: 'Heal' })).toBeInTheDocument()
    const strength = (score: number) => screen.getByRole('button', { name: new RegExp(`STR.*${score}`) })
    expect(strength(14)).toBeInTheDocument()
    click('Gear')
    click('Main Hand: Empty')
    click('Star Sword')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    click('Core')
    fireEvent.click(strength(15))
    const fullAbility = screen.getByRole('dialog', { name: 'Strength' })
    expect(fullAbility).toHaveTextContent('Star Sword')
    expect(screen.getByLabelText('Base Strength')).toHaveValue(14)
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    commitNumber('Strength Modifier', '4')
    click('Roll Strength Check')
    expect(screen.getByLabelText('Strength Check roll result')).toHaveTextContent('11 +4 = 15')
    click('Close details')
    fireEvent.click(screen.getByRole('button', { name: /^Initiative/ }))
    commitNumber('Base Initiative', '-4')
    click('Roll Initiative')
    expect(screen.getByLabelText('Initiative roll result')).toHaveTextContent('11 -3 = 8')
    click('Close details')
    click('Spells')
    fireEvent.click(screen.getByRole('button', { name: /^Spell Attack/ }))
    click('Roll Spell Attack Bonus')
    expect(screen.getByLabelText('Spell Attack Bonus roll result')).toHaveTextContent('11 +0 = 11')
    click('Close details')

    click('Short View')
    const summary = screen.getByRole('banner', { name: 'Character summary' })
    expect(within(summary).getByRole('group', { name: 'Hit Points' })).toBeInTheDocument()
    const tabs = screen.getByRole('tablist', { name: 'Short view sections' })
    expect(within(tabs).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Character', 'Spells', 'Skills', 'Inventory'])
    expect(screen.getByAltText('Default character silhouette')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /STR 15/ }))
    const ability = screen.getByRole('dialog', { name: 'Strength' })
    expect(ability).toHaveTextContent('Star Sword')
    click('Roll Strength')
    expect(screen.getByLabelText('Strength roll result')).toHaveTextContent('11 +4 = 15')
    click('Close details')
    click('Main Hand: Star Sword')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Apply bonuses while equipped' }))
    click('Close Star Sword')
    expect(screen.getByRole('button', { name: /STR 14/ })).toBeInTheDocument()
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

  it('keeps catalog choices and custom entries in IndexedDB and duplicates their state', async () => {
    const database = `free-character-flow-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save(freeCharacter())
    const onEdit = vi.fn()
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} onEdit={onEdit} />)

    click('Manage Abilities')
    fireEvent.click(screen.getByText('Wizard Suggestions', { exact: true }))
    click('Add Arcane Recovery')
    click('Add Custom Ability')
    fill('Ability Name', 'Second Breath')
    fill('Description', 'A moment of calm.')
    fill('Maximum Uses', '2')
    click('Save Ability')
    click('Close details')
    click('Manage Resources')
    click('Add Resource')
    fill('Resource Name', 'Focus')
    fill('Maximum', '3')
    click('Save Resource')
    click('Close details')
    click('Spells')
    click('Manage Spells')
    click('Add Custom Spell')
    fill('Spell Name', 'Silver Path')
    fill('Description', 'A trail of silver light.')
    fill('Spell Level', '12')
    click('Save Spell')

    fireEvent.click(screen.getByText('Spell Catalog', { exact: true }))
    expect(within(screen.getByLabelText('Catalog Spell')).queryByRole('option', { name: 'Eldritch Blast' })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Browse all classes' }))
    fill('Search Spells', 'eldritch')
    fill('Catalog Spell', 'eldritch-blast')
    click('Add Catalog Spell')
    click('Close details')
    click('Short View')
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    expect(screen.getByRole('button', { name: /Silver Path/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Level 12' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    click('Use Second Breath')
    click('Decrease Focus')
    click('Full View')
    click('Edit character')
    await waitFor(() => expect(onEdit).toHaveBeenCalledOnce())
    view.unmount()

    const reopened = new IndexedDbCharacterRepository(database)
    const saved = await reopened.get(hero.id)
    const duplicate = await reopened.duplicate(hero.id, 'Second Vela')
    expect(duplicate?.id).not.toBe(hero.id)
    expect(duplicate).toMatchObject({ ruleset: 'free', free: saved?.free, features: saved?.features, spells: saved?.spells })
    expect(saved).toMatchObject({ free: { resources: [{ name: 'Focus', current: 2, max: 3 }] } })
    expect(saved?.features).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Arcane Recovery' }),
      expect.objectContaining({ name: 'Second Breath', usesRemaining: 1 }),
    ]))
    expect(saved?.spells).toEqual(expect.arrayContaining([
      expect.objectContaining({ spellId: 'eldritch-blast' }),
      expect.objectContaining({ custom: { name: 'Silver Path', description: 'A trail of silver light.', level: 12 } }),
    ]))

    if (!saved) throw new Error('Free character was not saved')
    render(<CharacterCreator existing={saved} onSave={async (record) => { await reopened.save(record) }} onCancel={vi.fn()} />)
    fill('Class', 'cleric')
    fill('Level', '26')
    click('Save Changes')
    await waitFor(async () => expect(await reopened.get(hero.id)).toMatchObject({
      classId: 'cleric', level: 26, features: saved.features, spells: saved.spells, free: { resources: saved.free?.resources },
    }))
  })

  it('keeps unsaved changes in the sheet after a write failure and retries them', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save(freeCharacter())
    vi.spyOn(repository, 'save').mockRejectedValueOnce(new Error('Storage unavailable'))
    const onBack = vi.fn()
    render(<CharacterSheet character={hero} repository={repository} onBack={onBack} onEdit={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /STR.*14/ }))
    commitNumber('Base Strength', '23')
    click('Close details')
    click('Back to characters')
    expect(await screen.findByRole('alert')).toHaveAttribute('title', 'Storage unavailable')
    expect(onBack).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /STR.*23/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('alert'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))
    click('Back to characters')
    await waitFor(() => expect(onBack).toHaveBeenCalledOnce())
    expect(await repository.get(hero.id)).toMatchObject({ abilities: { str: 23 } })
  })
})
