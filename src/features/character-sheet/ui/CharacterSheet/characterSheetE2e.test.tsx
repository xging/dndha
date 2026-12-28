import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

describe('Character Sheet persistence flow', () => {
  it('creates, edits, reloads and restores a character', async () => {
    const repository = new InMemoryCharacterRepository()
    let created: CharacterRecord | null = null
    const portrait = 'data:image/webp;base64,AAAA'
    let finishPortraitUpload!: (url: string) => void
    vi.spyOn(imageUpload, 'readImageAsWebp').mockReturnValue(new Promise((resolve) => {
      finishPortraitUpload = resolve
    }))

    const creatorView = render(
      <CharacterCreator
        onSave={async (record) => {
          created = await repository.save(record)
        }}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Character Name *'), {
      target: { value: 'Kaelen' },
    })
    fireEvent.change(screen.getByLabelText('Upload portrait'), {
      target: { files: [new File(['portrait'], 'portrait.webp', { type: 'image/webp' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: '2. Species' }))
    fireEvent.click(screen.getByRole('radio', { name: /Elf/i }))
    fireEvent.click(screen.getByRole('button', { name: '3. Class' }))
    fireEvent.click(screen.getByRole('radio', { name: /Wizard/i }))
    fireEvent.click(screen.getByRole('button', { name: '7. Review' }))
    expect(screen.getByRole('button', { name: 'Processing portrait…' })).toBeDisabled()
    finishPortraitUpload(portrait)
    await screen.findByRole('button', { name: 'Create Character' })
    fireEvent.click(screen.getByRole('button', { name: 'Create Character' }))

    await waitFor(() => expect(created).not.toBeNull())
    creatorView.unmount()

    if (!created) throw new Error('Character was not created')
    const hero: CharacterRecord = created
    const firstSheet = render(
      <CharacterSheet
        character={hero}
        repository={repository}
        initialViewMode="short"
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    expect(screen.getByRole('img', { name: 'Kaelen portrait' })).toHaveAttribute('src', portrait)
    fireEvent.click(screen.getByRole('button', { name: 'Full View' }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease HP by 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Backstory' }), {
      target: { value: 'Saved after a reload.' },
    })

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'), {
      timeout: 2000,
    })
    firstSheet.unmount()

    const restored = await repository.get(hero.id)
    expect(restored?.name).toBe('Kaelen')
    expect(restored?.currentHp).toBeLessThan(restored?.maxHp ?? 0)
    expect(restored?.notes.backstory).toBe('Saved after a reload.')
    if (!restored) throw new Error('Character was not restored')

    render(
      <CharacterSheet
        character={restored}
        repository={repository}
        onBack={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Kaelen' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    expect(screen.getByRole('textbox', { name: 'Backstory' })).toHaveValue(
      'Saved after a reload.',
    )
  })
})
