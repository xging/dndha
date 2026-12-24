import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CharacterRecord } from '../../domain/character'
import { CharacterCreator } from './CharacterCreator'

afterEach(cleanup)

describe('CharacterCreator', () => {
  it('validates required name and saves a created character on Review', async () => {
    const onSave = vi.fn<(record: CharacterRecord) => Promise<void>>(async () => undefined)
    render(<CharacterCreator onSave={onSave} onCancel={vi.fn()} />)

    // Jump straight to Review without a name: Create button must be disabled and issue shown.
    fireEvent.click(screen.getByRole('button', { name: '7. Review' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Character name is required.')
    expect(screen.getByRole('button', { name: 'Create Character' })).toBeDisabled()

    // Use the Fix button to jump back to Profile and fill the name.
    fireEvent.click(screen.getByRole('button', { name: 'Fix' }))
    fireEvent.change(screen.getByLabelText('Character Name *'), {
      target: { value: 'Kaelen' },
    })

    // Pick Elf on Species step and Wizard on Class step.
    fireEvent.click(screen.getByRole('button', { name: '2. Species' }))
    fireEvent.click(screen.getByRole('radio', { name: /Elf/i }))

    fireEvent.click(screen.getByRole('button', { name: '3. Class' }))
    fireEvent.click(screen.getByRole('radio', { name: /Wizard/i }))

    // Go to Review and create.
    fireEvent.click(screen.getByRole('button', { name: '7. Review' }))
    const createBtn = screen.getByRole('button', { name: 'Create Character' })
    expect(createBtn).toBeEnabled()
    fireEvent.click(createBtn)

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    const saved = onSave.mock.calls[0]?.[0]
    expect(saved).toMatchObject({
      name: 'Kaelen',
      speciesId: 'elf',
      classId: 'wizard',
      level: 1,
      ruleset: 'dnd-5e-2024',
    })
    expect(saved?.inventory.length).toBeGreaterThan(0)
  })

  it('supports Point Buy budget tracking on the Abilities step', () => {
    render(<CharacterCreator onSave={vi.fn()} onCancel={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: '4. Abilities' }))
    fireEvent.click(screen.getByRole('radio', { name: /Point Buy/i }))
    expect(screen.getByRole('radio', { name: /27 pts left/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Increase Strength' }))
    expect(screen.getByRole('radio', { name: /26 pts left/i })).toBeInTheDocument()
  })
})
