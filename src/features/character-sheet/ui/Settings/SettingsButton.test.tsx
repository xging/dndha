import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { setLocale } from '../../i18n/useI18n'
import { CharacterList } from '../CharacterList/CharacterList'

afterEach(() => {
  cleanup()
  setLocale('en')
  localStorage.removeItem('dndha.locale')
})

describe('language settings', () => {
  it('switches the character list to Russian and remembers the choice', () => {
    const { unmount } = render(<CharacterList characters={[]} error={null} onRetry={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Characters' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Русский' }))

    expect(screen.getByRole('heading', { name: 'Персонажи' })).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Настройки' })).toBeInTheDocument()
    expect(localStorage.getItem('dndha.locale')).toBe('ru')

    unmount()
    render(<CharacterList characters={[]} error={null} onRetry={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Персонажи' })).toBeInTheDocument()
  })
})
