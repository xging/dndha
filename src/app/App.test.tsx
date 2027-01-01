import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../features/character-sheet/domain/character'
import { setLocale } from '../features/character-sheet/i18n/useI18n'
import { IndexedDbCharacterRepository } from '../features/character-sheet/services/characterRepository'
import { CAMPAIGN_RULES_STORAGE_KEY } from '../features/character-sheet/services/campaignRulesStorage'
import { App } from './App'

vi.mock('../features/dice-roller/ui/DiceRoller', () => ({
  DiceRoller: ({ onHome, homeLabel }: { onHome: () => void; homeLabel: string }) => (
    <main aria-label="Dice Roller"><button onClick={onHome}>{homeLabel}</button></main>
  ),
}))

afterEach(() => {
  cleanup()
  setLocale('en')
  window.history.replaceState(null, '', '/')
  localStorage.clear()
})

it('navigates between home, the existing characters and dice without losing saved characters', async () => {
  setLocale('en')
  const repository = new IndexedDbCharacterRepository()
  const hero = createCharacterRecord({
    name: 'Aria', speciesId: 'species.elf', classId: 'class.wizard',
    backgroundId: 'background.sage', level: 3,
    abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
    maxHp: 17,
  })
  await repository.save(hero)
  try {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Characters/ }))
    expect(await screen.findByText('Aria')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dice' }))
    expect(screen.getByRole('main', { name: 'Dice Roller' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: /Characters/ }))
    expect(await screen.findByText('Aria')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: /Dice Roller/ }))
    expect(screen.getByRole('main', { name: 'Dice Roller' })).toBeInTheDocument()
  } finally {
    await repository.delete(hero.id)
  }
})

it('restores a route on browser navigation and changes the home language', async () => {
  window.history.replaceState(null, '', '#/characters')
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Characters' })).toBeInTheDocument()
  act(() => {
    window.history.replaceState(null, '', '#/')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
  const dialog = screen.getByRole('dialog', { name: 'Settings' })
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Русский' }))
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  expect(screen.getByRole('button', { name: /Персонажи/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Бросок кубиков/ })).toBeInTheDocument()
})

it.each([
  { action: 'Duplicate', method: 'duplicate' as const, error: 'Could not duplicate the character.' },
  { action: 'Delete', method: 'delete' as const, error: 'Could not delete the character.' },
])('shows an error when $action fails without removing the character', async ({ action, method, error }) => {
  const repository = new IndexedDbCharacterRepository()
  const hero = createCharacterRecord({
    name: 'Aria', speciesId: 'species.elf', classId: 'class.wizard',
    backgroundId: 'background.sage', level: 3,
    abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
    maxHp: 17,
  })

  await repository.save(hero)
  const failure = vi.spyOn(IndexedDbCharacterRepository.prototype, method).mockRejectedValueOnce(new Error('Storage unavailable'))
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    window.history.replaceState(null, '', '#/characters')
    render(<App />)
    await screen.findByText('Aria')
    fireEvent.click(screen.getByRole('button', { name: action }))
    if (method === 'delete') fireEvent.click(screen.getByRole('button', { name: 'Delete character' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(error)
    expect(screen.getByText('Aria')).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('alert')).toBeNull()
  } finally {
    failure.mockRestore()
    log.mockRestore()
    await repository.delete(hero.id)
  }
})

it('preserves unreadable campaign data and disables editing rather than replacing it', async () => {
  const raw = '{broken'
  localStorage.setItem(CAMPAIGN_RULES_STORAGE_KEY, raw)
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    window.history.replaceState(null, '', '#/characters')
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Campaign rules could not be loaded or saved')
    expect(localStorage.getItem(CAMPAIGN_RULES_STORAGE_KEY)).toBe(raw)
    fireEvent.click(screen.getByRole('button', { name: 'Campaign rules' }))
    const dialog = screen.getByRole('dialog', { name: 'Campaign Rules' })
    expect(within(dialog).getByRole('button', { name: 'Create pack' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Import JSON…' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Download JSON' })).toBeEnabled()
    expect(localStorage.getItem(CAMPAIGN_RULES_STORAGE_KEY)).toBe(raw)
  } finally {
    warning.mockRestore()
  }
})

it('keeps the campaign draft when storage refuses a save', async () => {
  const setItem = Storage.prototype.setItem
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key === CAMPAIGN_RULES_STORAGE_KEY) throw new Error('Storage full')
    return setItem.call(this, key, value)
  })
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    window.history.replaceState(null, '', '#/characters')
    render(<App />)
    await screen.findByRole('heading', { name: 'Characters' })
    fireEvent.click(screen.getByRole('button', { name: 'Campaign rules' }))
    const dialog = screen.getByRole('dialog', { name: 'Campaign Rules' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create pack' }))
    fireEvent.change(within(dialog).getByLabelText('Pack name'), { target: { value: 'My campaign' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save pack' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Campaign rules could not be loaded or saved')
    expect(within(dialog).getByLabelText('Pack name')).toHaveValue('My campaign')
    expect(within(dialog).queryByText('Saved “My campaign”.')).not.toBeInTheDocument()
    expect(localStorage.getItem(CAMPAIGN_RULES_STORAGE_KEY)).toBeNull()
  } finally {
    storage.mockRestore()
    warning.mockRestore()
  }
})
