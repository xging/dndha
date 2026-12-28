import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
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
    const view = render(<CharacterSheet character={hero} repository={repository} initialViewMode="short" onBack={onBack} />)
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
    click('Character Photos')
    fireEvent.change(screen.getByLabelText('Portrait', { exact: true }), {
      target: { files: [new File(['portrait'], 'portrait.webp', { type: 'image/webp' })] },
    })
    expect(await screen.findByRole('img', { name: 'Kaelen portrait' })).toHaveAttribute('src', portrait)
    click('Close details')
    click('Full View')
    expect(screen.getByRole('button', { name: /STR.*14/ })).toBeInTheDocument()
    click(/STR.*14/)
    change('Base Strength', '15')
    click('Close details')
    click('Edit character')
    const profile = screen.getByRole('dialog', { name: 'Basic Information' })
    fireEvent.change(within(profile).getByLabelText('Class', { exact: true }), { target: { value: 'fighter' } })
    click('Save Changes')
    click('Short View')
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
    render(<CharacterSheet character={reopened} repository={repository} initialViewMode="short" onBack={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Hit Points' })).toHaveTextContent('0 / 10')
    expect(screen.getByRole('img', { name: 'Kaelen portrait' })).toHaveAttribute('src', portrait)
  })
})
