import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HEROIC_START_PACK, resolveCampaignRules } from '../../domain/campaignRules'
import { CharacterCreator } from './CharacterCreator'

afterEach(cleanup)

describe('Basic character creation', () => {
  it('uses the character page styling and keeps cancel available', () => {
    const onCancel = vi.fn()
    render(<CharacterCreator onSave={vi.fn()} onCancel={onCancel} />)
    expect(screen.getByRole('banner')).toHaveClass('ds-rpg-masthead')
    expect(screen.getByRole('heading', { name: 'Create Character' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Basic information' }).closest('.ds-rpg-page')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('keeps form actions disabled while saving and shows a save error', async () => {
    let rejectSave: (reason: Error) => void = () => {}
    const onSave = vi.fn(() => new Promise<void>((_, reject) => { rejectSave = reject }))
    render(<CharacterCreator onSave={onSave} onCancel={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Character Name'), { target: { value: 'Bryn' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create Character' }))
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    rejectSave(new Error('Save failed'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed')
    expect(screen.getByRole('button', { name: 'Create Character' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
  })

  it('saves with only a name and the campaign level, without assigning game data', async () => {
    const onSave = vi.fn(async () => {})
    render(<CharacterCreator campaignRules={resolveCampaignRules(HEROIC_START_PACK)} onSave={onSave} onCancel={vi.fn()} />)
    const submit = screen.getByRole('button', { name: 'Create Character' })
    expect(submit).toBeDisabled()
    expect(screen.getByLabelText('Level')).toHaveValue(3)
    expect(screen.queryByLabelText('Maximum HP')).not.toBeInTheDocument()
    expect(screen.queryByText('Upload portrait')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Character Name'), { target: { value: 'Bryn' } })
    fireEvent.click(submit)
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      ruleset: 'dnd-5e-2024', name: 'Bryn', level: 3, campaignId: 'heroic-start',
      speciesId: '', classId: '', backgroundId: '', subclassId: null,
      setup: { unassignedAbilities: ['str', 'dex', 'con', 'int', 'wis', 'cha'], hpUnset: true },
      inventory: [], skills: [], features: [], spells: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    })))
  })

  it.each(['dnd-5e-2024', 'free'])('offers an optional class-specific subclass starting at level 3 in %s', async (mode) => {
    const onSave = vi.fn(async () => {})
    render(<CharacterCreator onSave={onSave} onCancel={vi.fn()} />)
    const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } })
    if (mode === 'free') fireEvent.click(screen.getByRole('radio', { name: 'Free' }))
    fill('Character Name', 'Mira')
    fireEvent.click(screen.getByRole('button', { name: 'Class: None' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Class' })).getByRole('button', { name: 'Воин' }))
    fill('Level', '2')
    expect(screen.queryByRole('button', { name: /^Subclass:/ })).not.toBeInTheDocument()
    fill('Level', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Subclass: None' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Subclass' })).getByRole('button', { name: 'Чемпион' }))
    fireEvent.click(screen.getByRole('button', { name: 'Class: Воин' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choose Class' })).getByRole('button', { name: 'Волшебник' }))
    expect(screen.getByRole('button', { name: 'Subclass: None' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('Additional Details'))
    fill('Languages', 'Common, Elvish, common')
    fireEvent.click(screen.getByRole('button', { name: 'Create Character' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      level: 3, classId: 'class.wizard', subclassId: null, profile: expect.objectContaining({ languages: ['Common', 'Elvish'] }),
    })))
  })

  it('respects campaign level bounds while allowing stepper and direct entry', () => {
    render(<CharacterCreator onSave={vi.fn()} onCancel={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Decrease Level' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Increase Level' }))
    expect(screen.getByLabelText('Level')).toHaveValue(2)
    fireEvent.change(screen.getByLabelText('Level'), { target: { value: '20' } })
    expect(screen.getByRole('button', { name: 'Increase Level' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: 'Free' }))
    expect(screen.getByRole('button', { name: 'Increase Level' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Increase Level' }))
    expect(screen.getByLabelText('Level')).toHaveValue(21)
  })
})
