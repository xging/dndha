import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createCharacterRecord, createFreeCharacterData } from '../../domain/character'
import { setLocale } from '../../i18n/useI18n'
import { CharacterList } from './CharacterList'

afterEach(cleanup)

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) { this.setAttribute('open', '') },
  })
})

afterAll(() => { Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal') })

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
  it('places settings and rules beside the title without the creation action', () => {
    render(
      <CharacterList
        characters={[]}
        error={null}
        onRetry={vi.fn()}
        onCreate={vi.fn()}
        headerActions={<button type="button">Rules</button>}
      />,
    )
    const header = within(screen.getByRole('banner'))
    const title = header.getByRole('heading', { name: 'Characters' })
    expect(header.queryByRole('button', { name: 'New Character' })).not.toBeInTheDocument()
    const settings = header.getByRole('button', { name: 'Settings' })
    const rules = header.getByRole('button', { name: 'Rules' })

    const actions = settings.parentElement
    expect(actions).toHaveClass('ds-rpg-masthead__actions')
    expect(actions).toContainElement(rules)
    expect(actions?.parentElement).toBe(title.parentElement)
    expect(header.getAllByRole('button')).toHaveLength(2)
  })

  it('creates a character from the card before the character list', () => {
    const onCreate = vi.fn()
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} onCreate={onCreate} />)

    const button = screen.getByRole('button', { name: 'New Character' })
    expect(button).toHaveClass('ds-button--primary', 'ds-button--animated', 'ds-button--full')
    expect(button.compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(button.firstElementChild).toHaveTextContent('+')
    expect(button.firstElementChild).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(button)
    expect(onCreate).toHaveBeenCalledOnce()
  })

  it('keeps page controls outside the keyboard-focusable character scroll region', () => {
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} onCreate={vi.fn()} />)
    const region = screen.getByRole('region', { name: 'Characters' })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(region).toContainElement(screen.getByRole('list'))
    expect(region).not.toContainElement(screen.getByRole('button', { name: 'New Character' }))
    expect(region).not.toContainElement(screen.getByRole('button', { name: 'All (1)' }))
    expect(region).not.toContainElement(screen.getByRole('button', { name: 'Settings' }))
  })

  it('shows the top fade only while the character list is scrolled', () => {
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    const region = screen.getByRole('region', { name: 'Characters' })
    const container = region.parentElement
    expect(container).not.toHaveClass('character-list__results-container--scrolled')
    fireEvent.scroll(region, { target: { scrollTop: 40 } })
    expect(container).toHaveClass('character-list__results-container--scrolled')
    fireEvent.scroll(region, { target: { scrollTop: 0 } })
    expect(container).not.toHaveClass('character-list__results-container--scrolled')
  })

  it('offers one creation card in the empty state and hides it without a creation handler', () => {
    const onCreate = vi.fn()
    const { rerender } = render(<CharacterList characters={[]} error={null} onRetry={vi.fn()} onCreate={onCreate} />)
    fireEvent.click(screen.getByRole('button', { name: 'New Character' }))
    expect(onCreate).toHaveBeenCalledOnce()
    rerender(<CharacterList characters={[]} error={null} onRetry={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'New Character' })).not.toBeInTheDocument()
  })

  it('shows who the character is and their hit points', () => {
    render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('Aria')
    expect(row).toHaveTextContent('Level 3 · Elf · Wizard')
    expect(row).toHaveTextContent('Evoker')
    expect(row).toHaveTextContent(/HP\s*9\s*\/\s*17/)
  })

  it('omits the free-mode label from character cards in both languages', () => {
    const freeCharacter = { ...aria, ruleset: 'free' as const, free: createFreeCharacterData() }
    const { unmount } = render(<CharacterList characters={[freeCharacter]} error={null} onRetry={vi.fn()} onOpen={vi.fn()} />)
    try {
      expect(screen.getByRole('listitem')).toHaveTextContent('Level 3 · Elf · Wizard')
      expect(screen.getByRole('listitem')).not.toHaveTextContent('Free')
      act(() => setLocale('ru'))
      expect(screen.getByRole('listitem')).toHaveTextContent('Ур. 3 · Эльф · Волшебник')
      expect(screen.getByRole('listitem')).not.toHaveTextContent('Свободно')
    } finally {
      unmount()
      setLocale('en')
    }
  })

  it('updates the class background without a separate class banner', () => {
    const { rerender } = render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    const background = () => screen.getByRole('listitem').querySelector<HTMLElement>('.ds-rpg-character__background > span')?.style.backgroundImage
    expect(background()).toContain('wizard.webp')
    expect(screen.getByRole('listitem').querySelector('.ds-rpg-class-banner')).toBeNull()
    rerender(<CharacterList characters={[{ ...aria, classId: 'class.bard' }]} error={null} onRetry={vi.fn()} />)
    expect(background()).toContain('bard.webp')
    expect(screen.getByRole('listitem').querySelector('.ds-rpg-class-banner')).toBeNull()
  })

  it('updates health after receiving the saved character', () => {
    const { rerender } = render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    rerender(<CharacterList characters={[{ ...aria, currentHp: 3, maxHp: 20 }]} error={null} onRetry={vi.fn()} />)
    expect(screen.getByRole('listitem')).toHaveTextContent(/HP\s*3\s*\/\s*20/)
  })

  it('updates labels and unavailable explanations when the locale changes', () => {
    const { unmount } = render(<CharacterList characters={[aria]} error={null} onRetry={vi.fn()} />)
    try {
      expect(screen.getByRole('button', { name: 'Mine. Not available yet' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Mine. Not available yet' }))
      act(() => setLocale('ru'))
      expect(screen.getByRole('button', { name: /Мои.*недоступно/i })).toBeInTheDocument()
      expect(screen.getByRole('listitem')).toHaveTextContent('Ур. 3 · Эльф · Волшебник')
      expect(screen.getByRole('listitem')).toHaveTextContent('Воплотитель')
    } finally {
      unmount()
      setLocale('en')
    }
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

  it('marks unavailable filters and navigation without changing the displayed list', () => {
    const onOpen = vi.fn()
    const onEdit = vi.fn()
    const onDuplicate = vi.fn()
    const second = { ...aria, id: 'second', name: 'Bryn' }
    render(<CharacterList characters={[aria, second]} error={null} onRetry={vi.fn()} onOpen={onOpen} onEdit={onEdit} onDuplicate={onDuplicate} />)
    const filter = screen.getByRole('button', { name: 'Favorites. Not available yet', pressed: false })
    expect(filter).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(filter)
    expect(screen.getByText('Aria')).toBeInTheDocument()
    expect(screen.getByText('Bryn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All (2)' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Dice. Not available yet' })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Open Aria' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'Duplicate' })[0])
    expect(onOpen).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onDuplicate).toHaveBeenCalledOnce()
  })
})
