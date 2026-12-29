import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { createCharacterRecord, type CharacterRecord } from '../../domain/character'
import { IndexedDbCharacterRepository, InMemoryCharacterRepository } from '../../services/characterRepository'
import * as imageUpload from '../../services/imageUpload'
import { CharacterCreator } from '../CharacterCreator/CharacterCreator'
import { CharacterSheet } from './CharacterSheet'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const change = (label: string, value: string) => {
  const field = screen.getByLabelText(label, { exact: true })
  fireEvent.change(field, { target: { value } })
  fireEvent.blur(field)
}

describe('Character profile to sheet flow', () => {
  it('uses an available higher-level slot without changing the learned spell level', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({
      ...createCharacterRecord({ name: 'Mira', speciesId: 'elf', classId: 'wizard', backgroundId: 'sage',
        abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 }, maxHp: 20 }),
      spellSlotCapacity: [1, 1],
      spells: [{ spellId: 'magic-missile', prepared: true }],
    })

    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click(/^Magic Missile/)
    click('Cast Magic Missile')
    const dialog = within(screen.getByRole('dialog', { name: 'Cast Magic Missile' }))
    expect(dialog.getByText('One additional dart for each slot level above 1st.')).toBeInTheDocument()
    fireEvent.change(dialog.getByLabelText('Spell slot'), { target: { value: '1' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Cast Magic Missile' }))
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      spellSlotOverrides: { '1': 1 }, spells: [{ spellId: 'magic-missile', prepared: true }],
    }))
    expect(dialog.getByLabelText('Spell slot')).toHaveValue('0')
    fireEvent.click(dialog.getByRole('button', { name: 'Cast Magic Missile' }))
    expect(dialog.getByText(/No suitable spell slots remain/)).toBeInTheDocument()
    await waitFor(async () => expect((await repository.get(hero.id))?.spellSlotOverrides).toEqual({ '0': 1, '1': 1 }))
  })

  it('uses the pact slot level while preserving existing spent-slot storage', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({
      ...createCharacterRecord({ name: 'Iris', speciesId: 'elf', classId: 'warlock', backgroundId: 'sage',
        level: 5, abilities: { str: 10, dex: 10, con: 10, int: 12, wis: 12, cha: 16 }, maxHp: 20 }),
      spells: [{ spellId: 'hold-person', prepared: true }],
    })
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('Spell mechanics')
    expect(screen.getByRole('button', { name: 'Use 3-level spell slot, 2 of 2 left' })).toBeInTheDocument()
    click('Close details')
    click(/^Hold Person/)
    click('Cast Hold Person')
    const dialog = within(screen.getByRole('dialog', { name: 'Cast Hold Person' }))
    expect(dialog.getByRole('option', { name: 'Level 3 (2 of 2 left)' })).toBeInTheDocument()
    fireEvent.click(dialog.getByRole('button', { name: 'Cast Hold Person' }))
    await waitFor(async () => expect((await repository.get(hero.id))?.spellSlotOverrides).toEqual({ '0': 1 }))
    click('Close details')
    click('Spell mechanics')
    click('Manage Spell Slots')
    expect(screen.getByLabelText('Level 3 Slots')).toHaveValue(2)
    change('Level 1 Slots', '1')
    click('Close details')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      spellSlotCapacity: [1, 0, 2, 0, 0, 0, 0, 0, 0], spellSlotOverrides: { '0': 0, '2': 1 },
    }))
    click('Spell mechanics')
    expect(screen.getByRole('button', { name: 'Use 3-level spell slot, 1 of 2 left' })).toBeInTheDocument()
  })

  it('updates the structured Fire Bolt scaling when character level changes', async () => {
    const repository = new InMemoryCharacterRepository()
    const hero = await repository.save({
      ...createCharacterRecord({ name: 'Mira', speciesId: 'elf', classId: 'wizard', backgroundId: 'sage',
        level: 4, abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 }, maxHp: 20 }),
      spells: [{ spellId: 'fire-bolt', prepared: false }],
    })
    render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    expect(screen.queryByText('2d10 fire')).toBeNull()
    click('Level and experience')
    change('Level', '5')
    click('Close details')
    click(/^Fire Bolt/)
    expect(screen.getByText('2d10 fire')).toBeInTheDocument()
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      level: 5, spells: [{ spellId: 'fire-bolt', prepared: false }],
    }))
  })

  it('edits and removes a preset spell from the sheet without changing the catalog', async () => {
    const database = `spell-copy-${crypto.randomUUID()}`
    const repository = new IndexedDbCharacterRepository(database)
    const hero = await repository.save({
      ...createCharacterRecord({ name: 'Mira', speciesId: 'elf', classId: 'wizard', backgroundId: 'sage',
        abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 }, maxHp: 20 }),
      spells: [{ spellId: 'magic-missile', prepared: true }],
      concentrationSpellId: 'magic-missile',
    })
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click(/^Magic Missile/)
    click('Edit Magic Missile')
    change('Name', 'Silver Missile')
    change('Description', 'A personal version.')
    change('Range', '500 feet')
    click('Save item')
    await waitFor(async () => expect(await repository.get(hero.id)).toMatchObject({
      concentrationSpellId: 'magic-missile',
      spells: [{ spellId: 'magic-missile', prepared: true, definition: {
        name: 'Silver Missile', properties: expect.arrayContaining([
          { name: 'Level', value: '1' }, { name: 'Range', value: '500 feet' },
        ]),
      } }],
    }))
    view.unmount()

    const reopened = new IndexedDbCharacterRepository(database)
    const saved = (await reopened.get(hero.id))!
    render(<CharacterSheet character={saved} repository={reopened} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    expect(screen.getByRole('button', { name: /^Silver Missile/ })).toBeInTheDocument()
    click('Remove Silver Missile')
    click('Confirm removal')
    expect(screen.queryByRole('button', { name: /^Silver Missile/ })).toBeNull()
    click('+ Add spell')
    const catalog = within(screen.getByRole('dialog', { name: 'Manage Spells' }))
    expect(catalog.getByRole('button', { name: 'Add Magic Missile' })).toBeInTheDocument()
    fireEvent.click(catalog.getByRole('button', { name: 'Add Magic Missile' }))
    await waitFor(async () => expect(await reopened.get(hero.id)).toMatchObject({
      concentrationSpellId: null, spells: [{ spellId: 'magic-missile', prepared: false }],
    }))
  })

  it('persists session updates on a legacy character and clears concentration when its spell is removed', async () => {
    const db = 'legacy-session-' + crypto.randomUUID()
    const repository = new IndexedDbCharacterRepository(db)
    const hero = await repository.save({
      ...createCharacterRecord({ name: 'Mira', speciesId: 'elf', classId: 'wizard', backgroundId: 'sage',
        abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 }, maxHp: 20 }),
      tempHp: 4, initiativeBonusOverride: -2,
      spells: [{ spellId: 'bless', prepared: true }, { spellId: 'guidance', prepared: false }],
    })
    const back = vi.fn()
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={back} />)
    click('Edit Hit Points')
    change('Custom HP amount', '9')
    click('Damage')
    click('Death save failure 1')
    click('Close details')
    click('Effects')
    change('Condition or effect', 'Poisoned')
    click('Add effect')
    click('Close details')
    const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }))
    tab('Spells')
    click('Spell mechanics')
    change('Concentration', 'guidance')
    change('Concentration', 'bless')
    click('Close details')
    tab('Character')
    expect(screen.getByRole('button', { name: /Effects.*Poisoned.*Bless/ })).toBeInTheDocument()
    click('Level and experience')
    fireEvent.click(screen.getByLabelText('Apply HP increases'))
    click('Close details')
    click('Back to characters')
    await waitFor(() => expect(back).toHaveBeenCalledOnce())
    view.unmount()
    const reopened = new IndexedDbCharacterRepository(db)
    const saved = await reopened.get(hero.id)
    expect(saved).toMatchObject({ currentHp: 15, tempHp: 0, deathSavesFailures: 1, initiativeBonusOverride: -2,
      concentrationSpellId: 'bless', activeEffects: ['Poisoned'], autoLevelHp: false })
    if (!saved) throw new Error('Missing saved character')
    render(<CharacterSheet character={saved} repository={reopened} onBack={back} />)
    tab('Spells')
    click('+ Add spell')
    const catalog = within(screen.getByRole('dialog', { name: 'Manage Spells' }))
    fireEvent.click(catalog.getByRole('button', { name: 'Remove Bless' }))
    fireEvent.click(catalog.getByRole('button', { name: 'Confirm removing Bless' }))
    click('Close details')
    click('Spell mechanics')
    expect(screen.getByLabelText('Concentration')).toHaveValue('')
    click('Close details')
    expect(screen.getByRole('tab', { name: 'Spells' })).toHaveAttribute('aria-selected', 'true')
    tab('Character')
    click(/Effects.*Poisoned/)
    click('Remove Poisoned')
    click('Close details')
    click('Back to characters')
    await waitFor(() => expect(back).toHaveBeenCalledTimes(2))
    expect(await reopened.get(hero.id)).toMatchObject({ concentrationSpellId: null, activeEffects: [] })
  })

  it.each(['dnd-5e-2024', 'free'])('fills in the sheet after creating an empty %s profile', async (mode) => {
    const repository = new InMemoryCharacterRepository()
    const onCreated = vi.fn(async (record: CharacterRecord) => repository.save(record))
    const onBack = vi.fn()
    const portrait = 'data:image/webp;base64,AAAA'
    vi.spyOn(imageUpload, 'readImageAsWebp').mockResolvedValue(portrait)
    const creator = render(<CharacterCreator onSave={async (record) => { await onCreated(record) }} onCancel={vi.fn()} />)
    change('Character mode', mode)
    change('Character Name', 'Kaelen')
    click('Create Character')
    await waitFor(async () => expect(await repository.list()).toHaveLength(1))
    creator.unmount()

    const [hero] = await repository.list()
    const view = render(<CharacterSheet character={hero} repository={repository} onBack={onBack} />)
    expect(screen.getByRole('button', { name: /STR —/ })).toBeInTheDocument()
    const hp = screen.getByRole('group', { name: 'Hit Points' })
    expect(hp).toHaveTextContent('—')
    click('Decrease HP by 5')
    expect(screen.getByRole('dialog', { name: 'Hit Points' })).toBeInTheDocument()
    expect(screen.getByLabelText('Maximum HP')).toHaveValue(null)
    change('Maximum HP', '10')
    change('Current HP', '0')
    click('Close details')
    expect(hp).toHaveTextContent('0 / 10')

    click(/STR —/)
    change('Base Strength', '14')
    click('Close details')
    fireEvent.click(screen.getByRole('tab', { name: 'Skills' }))
    expect(screen.queryByRole('button', { name: /Athletics/ })).not.toBeInTheDocument()
    click('+ Add skill')
    click('Add Athletics')
    click('Close details')
    if (mode === 'free') {
      click(/^Athletics/)
      change('Athletics Bonus', '3')
      click('Close details')
    }
    expect(screen.getByRole('button', { name: /^Athletics/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('+ Add spell')
    click('Add Magic Missile')
    click('Close details')
    expect(screen.getByRole('button', { name: /^Magic Missile/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Character' }))
    fireEvent.change(screen.getByLabelText('Character photo file', { exact: true }), {
      target: { files: [new File(['portrait'], 'portrait.webp', { type: 'image/webp' })] },
    })
    expect(await screen.findByRole('img', { name: 'Kaelen portrait' })).toHaveAttribute('src', portrait)
    expect(screen.getByRole('banner').querySelector('img')).toHaveAttribute('src', portrait)
    expect(screen.getByRole('button', { name: /STR.*14/ })).toBeInTheDocument()
    click(/STR.*14/)
    change('Base Strength', '15')
    click('Close details')
    click('Edit character')
    const profile = screen.getByRole('dialog', { name: 'Basic Information' })
    fireEvent.change(within(profile).getByLabelText('Class', { exact: true }), { target: { value: 'fighter' } })
    click('Save Changes')
    expect(screen.getByRole('button', { name: /STR 15/ })).toBeInTheDocument()
    click('Back to characters')
    await waitFor(() => expect(onBack).toHaveBeenCalledOnce())
    view.unmount()

    const reopened = await repository.get(hero.id)
    const duplicate = await repository.duplicate(hero.id)
    expect(reopened).toMatchObject({
      classId: 'fighter', ruleset: mode, currentHp: 0, maxHp: 10, portraitDataUrl: portrait,
      spells: [{ spellId: 'magic-missile', prepared: false }],
      abilities: { str: 15 }, setup: { unassignedAbilities: ['dex', 'con', 'int', 'wis', 'cha'], hpUnset: false },
    })
    expect(duplicate).toMatchObject({ abilities: reopened?.abilities, setup: reopened?.setup, portraitDataUrl: portrait })
    if (!reopened) throw new Error('Character was not saved')
    render(<CharacterSheet character={reopened} repository={repository} onBack={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Hit Points' })).toHaveTextContent('0 / 10')
    expect(screen.getByRole('img', { name: 'Kaelen portrait' })).toHaveAttribute('src', portrait)
  })
})
