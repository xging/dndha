import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HEROIC_START_PACK, resolveCampaignRules } from '../../domain/campaignRules'
import { CharacterCreator } from './CharacterCreator'

afterEach(cleanup)

describe('Basic character creation', () => {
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
    fill('Character mode', mode)
    fill('Character Name', 'Mira')
    fill('Class', 'class.fighter')
    fill('Level', '2')
    expect(screen.queryByLabelText('Subclass')).not.toBeInTheDocument()
    fill('Level', '3')
    expect(screen.getByRole('option', { name: 'Чемпион' })).toBeInTheDocument()
    fill('Subclass', 'subclass.fighter.4')
    fill('Class', 'class.wizard')
    expect(screen.getByLabelText('Subclass')).toHaveValue('')
    expect(screen.queryByRole('option', { name: 'Чемпион' })).not.toBeInTheDocument()
    fill('Languages', 'Common, Elvish, common')
    fireEvent.click(screen.getByRole('button', { name: 'Create Character' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      level: 3, classId: 'class.wizard', subclassId: null, profile: expect.objectContaining({ languages: ['Common', 'Elvish'] }),
    })))
  })
})
