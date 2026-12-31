import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../../domain/character'
import { CharacterList } from './CharacterList'

afterEach(cleanup)

const aria = {
  ...createCharacterRecord({
    name: 'Aria',
    speciesId: 'species.elf',
    classId: 'class.wizard',
    subclassId: 'subclass.wizard.1',
    backgroundId: 'background.sage',
    level: 3,
    abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
    maxHp: 17,
  }),
  currentHp: 9,
}

describe('CharacterList', () => {
  it('creates a character using the animated button with a leading decorator', () => {
    const onCreate = vi.fn()
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} onCreate={onCreate} />)

    const button = screen.getByRole('button', { name: 'New Character' })
    expect(button).toHaveClass('ds-button--primary', 'ds-button--animated')
    expect(button.firstElementChild).toHaveTextContent('+')
    expect(button.firstElementChild).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(button)
    expect(onCreate).toHaveBeenCalledOnce()
  })

  it('shows who the character is and their hit points', () => {
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('Aria')
    expect(row).toHaveTextContent('Level 3 Эльф Волшебник')
    expect(row).toHaveTextContent('9/17 HP')
  })

  it('tells loading and empty states apart', () => {
    const { rerender } = render(<CharacterList characters={null} error={null} onRetry={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading characters')
    rerender(<CharacterList characters={[]} error={null} onRetry={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'No characters yet' })).toBeInTheDocument()
  })

  it('explains a failure and lets the user retry', () => {
    const onRetry = vi.fn()
    render(<CharacterList characters={null} error="Storage is blocked" onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Storage is blocked')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('confirms before deleting a character', () => {
    const onDelete = vi.fn()
    render(
      <CharacterList characters={[aria]} error={null} onRetry={vi.fn()} onDelete={onDelete} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete Aria?')

    fireEvent.click(screen.getByRole('button', { name: 'Delete character' }))
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(aria)
  })
})
