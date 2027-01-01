import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../features/character-sheet/domain/character'
import { setLocale } from '../features/character-sheet/i18n/useI18n'
import { InMemoryCharacterRepository } from '../features/character-sheet/services/characterRepository'
import { CharacterCreator } from '../features/character-sheet/ui/CharacterCreator/CharacterCreator'
import { CharacterList } from '../features/character-sheet/ui/CharacterList/CharacterList'
import { CharacterSheet } from '../features/character-sheet/ui/CharacterSheet/CharacterSheet'
import type { DiceEngineAdapter } from '../features/dice-roller/engine/diceEngineTypes'
import { DiceRoller } from '../features/dice-roller/ui/DiceRoller'
import { ThemeProvider } from '../shared/theme/ThemeProvider'

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.cookie = 'dnd_dice_skins=; Max-Age=0; Path=/'
})

it('keeps Characters on Skin 1 independently of the saved Dice Roller theme', async () => {
  setLocale('en')
  localStorage.setItem('dnd_ui_theme', 'minimal-dark')
  const adapter: DiceEngineAdapter = {
    initialize: vi.fn(async () => undefined),
    setScale: vi.fn(async () => undefined),
    setTheme: vi.fn(async () => undefined),
    roll: vi.fn(async () => []),
    clear: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  }
  const hero = createCharacterRecord({
    name: 'Aria', speciesId: 'species.elf', classId: 'class.wizard',
    backgroundId: 'background.sage', level: 3,
    abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
    maxHp: 17,
  })
  const { container, unmount } = render(
    <ThemeProvider>
      <DiceRoller adapter={adapter} />
      <CharacterList characters={[hero]} error={null} onRetry={() => {}} />
      <CharacterCreator onSave={vi.fn()} onCancel={vi.fn()} />
      <CharacterSheet character={hero} repository={new InMemoryCharacterRepository()} onBack={vi.fn()} />
    </ThemeProvider>,
  )

  const scopes = container.querySelectorAll('[data-classic-scope="true"]')
  expect(scopes).toHaveLength(3)
  expect([...scopes].every((scope) => scope.getAttribute('data-ui-theme') === 'skin-1')).toBe(true)
  expect(scopes[0].querySelector<HTMLElement>('.ds-rpg-character__background > span')?.style.backgroundImage)
    .toContain('wizard.webp')
  fireEvent.change(screen.getByLabelText('Character Name'), { target: { value: 'Draft name' } })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
  fireEvent.click(within(screen.getByRole('main', { name: 'Dice Roller' })).getByRole('button', { name: 'Settings' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'UI' }), { target: { value: 'skin-5' } })

  expect(document.querySelector('.dice-roller')).toHaveClass('dice-roller--skin-5')
  expect(screen.getByLabelText('d6 quantity')).toHaveTextContent('1')
  expect(screen.getByLabelText('Character Name')).toHaveValue('Draft name')
  expect([...scopes].every((scope) => scope.getAttribute('data-ui-theme') === 'skin-1')).toBe(true)
  expect(localStorage.getItem('dnd_ui_theme')).toBe('skin-5')

  fireEvent.click(within(scopes[0] as HTMLElement).getByRole('button', { name: 'Settings' }))
  const settings = within(scopes[0] as HTMLElement).getByRole('dialog', { name: 'Settings' })
  expect(within(settings).queryByRole('combobox', { name: 'Interface theme' })).toBeNull()
  expect(within(settings).getByRole('radio', { name: 'English' })).toBeChecked()
  unmount()

  const remounted = render(<CharacterList characters={[]} error={null} onRetry={() => {}} />)
  expect(remounted.container.querySelector('[data-ui-theme="skin-1"]')).toBeInTheDocument()
  expect(localStorage.getItem('dnd_ui_theme')).toBe('skin-5')
})
