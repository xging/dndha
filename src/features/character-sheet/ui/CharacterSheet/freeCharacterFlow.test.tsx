import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord, type CharacterRecord, type InventoryItemRecord } from '../../domain/character'
import { IndexedDbCharacterRepository, InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterCreator } from '../CharacterCreator/CharacterCreator'
import { CharacterSheet } from './CharacterSheet'

afterEach(() => {
  cleanup()
  localStorage.clear()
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
    fill('Level', '25')
    fill('Subclass', customOption.value)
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
    expect(screen.queryByLabelText('Character mode')).toBeNull()
    expect(screen.getByLabelText('Custom Class')).toHaveValue('Warden')
    fill('Class', 'wizard')
    click('Save Changes')
    await waitFor(async () => expect(await repository.get(created.id)).toMatchObject({
      ruleset: 'free', classId: 'wizard', free: { customProfile: {}, profileLabels: { classId: 'Wizard' } },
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
    expect(strength(15)).toHaveTextContent('(+1)')
    commitNumber('Strength Modifier', '4')
    expect(screen.queryByRole('button', { name: /roll/i })).toBeNull()
    click('Close details')
    expect(screen.queryByText('Initiative')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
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

  it('keeps catalog choices and custom entries in IndexedDB and duplicates their state', async () => {
    const database = `free-character-flow-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save(freeCharacter())
    const onBack = vi.fn()
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={onBack} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    click('Manage Abilities')
    click('Add Arcane Recovery')
    click('Create your own')
    fill('Name', 'Second Breath')
    fill('Description', 'A moment of calm.')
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
    click('Manage Spells')
    click('Create your own')
    fill('Name', 'Silver Path')
    fill('Description', 'A trail of silver light.')
    fill('Level', '12')
    click('Save item')

    fill('Search by name', 'eldritch')
    expect(screen.queryByRole('button', { name: 'Add Eldritch Blast' })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Only suggested for this character' }))
    click('Add Eldritch Blast')
    click('Close details')
    expect(screen.getByText('Silver Path', { selector: '.catalog-name' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    // Spending the ability also spends the Focus it costs.
    click('Use Second Breath')

    click('Manage Abilities')
    click('Edit Second Breath')
    fill('Name', 'Third Breath')
    click('Save item')
    click('Remove Third Breath')
    click('Add Third Breath')
    click('Close details')
    click('Edit character')
    fill('Class', 'cleric')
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
    expect(saved).toMatchObject({ classId: 'cleric', level: 26, free: { resources: [{ name: 'Focus', current: 2, max: 3 }] } })
    expect(saved?.features).toEqual([expect.objectContaining({ name: 'Arcane Recovery' })])
    expect(saved?.spells).toEqual([expect.objectContaining({ spellId: 'eldritch-blast' })])
    expect(saved?.elements?.map(({ definition }) => definition)).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: 'spell', name: 'Silver Path', properties: [{ name: 'Level', value: '12' }] }),
      // Removed and re-added from the personal library.
      expect.objectContaining({ category: 'ability', name: 'Third Breath', usage: expect.objectContaining({ limit: 2 }) }),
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
