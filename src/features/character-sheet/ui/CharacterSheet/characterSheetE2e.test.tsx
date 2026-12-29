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
    change('Concentration', 'guidance')
    change('Concentration', 'bless')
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
    click('Manage Spells')
    click('Remove Bless')
    click('Close details')
    expect(screen.getByLabelText('Concentration')).toHaveValue('')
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
    click('Manage Skills')
    change('Choose Skill', 'athletics')
    if (mode === 'free') change('Athletics Bonus', '3')
    else click('Add Skill')
    click('Close details')
    expect(screen.getByRole('button', { name: /Athletics/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Spells' }))
    click('Manage Spells')
    fireEvent.click(screen.getByText('Spell Catalog', { exact: true }))
    change('Catalog Spell', 'magic-missile')
    click('Add Catalog Spell')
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
