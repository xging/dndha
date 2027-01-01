import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createCharacterRecord } from '../features/character-sheet/domain/character'
import { setLocale } from '../features/character-sheet/i18n/useI18n'
import { IndexedDbCharacterRepository } from '../features/character-sheet/services/characterRepository'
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
