import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from './ThemeProvider'
import { useTheme } from './ThemeContext'
import { RpgClassBanner } from '../ui/dnd/RpgClassBanner/RpgClassBanner'

const ThemeControl = ({ label }: { label: string }) => {
  const context = useTheme()
  if (!context) throw new Error('Theme provider is missing')
  return (
    <div>
      <label>{label}<input /></label>
      <button onClick={() => context.setTheme('skin-4')}>{label}: {context.theme.id}</button>
    </div>
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  document.cookie = 'dnd_dice_skins=; Max-Age=0; Path=/'
  vi.restoreAllMocks()
})

describe('ThemeProvider', () => {
  it('synchronizes independent roots, keeps component state and restores the choice', () => {
    const first = render(<ThemeProvider><ThemeControl label="first" /></ThemeProvider>)
    render(<ThemeProvider><ThemeControl label="second" /></ThemeProvider>)
    fireEvent.change(screen.getByLabelText('second'), { target: { value: 'draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'first: skin-1' }))
    expect(screen.getByRole('button', { name: 'second: skin-4' })).toBeInTheDocument()
    expect(screen.getByLabelText('second')).toHaveValue('draft')
    expect(localStorage.getItem('dnd_ui_theme')).toBe('skin-4')
    first.unmount()
    render(<ThemeProvider><ThemeControl label="reloaded" /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'reloaded: skin-4' })).toBeInTheDocument()
  })

  it('restores legacy UI choice without changing the dice preferences cookie', () => {
    const legacy = { uiSkin: 'skin-3', diceTheme: 'glass', tableField: 'wood', soundEnabled: false }
    document.cookie = `dnd_dice_skins=${encodeURIComponent(JSON.stringify(legacy))}; Path=/`
    render(<ThemeProvider><ThemeControl label="legacy" /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'legacy: skin-3' })).toBeInTheDocument()
    expect(document.cookie).toContain(encodeURIComponent(JSON.stringify(legacy)))
  })

  it('uses the default for invalid saved themes and responds to other tabs', () => {
    localStorage.setItem('dnd_ui_theme', 'not-a-theme')
    render(<ThemeProvider><ThemeControl label="external" /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'external: skin-1' })).toBeInTheDocument()
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'dnd_ui_theme', newValue: 'skin-5' })))
    expect(screen.getByRole('button', { name: 'external: skin-5' })).toBeInTheDocument()
  })

  it('continues switching in memory when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(<ThemeProvider><ThemeControl label="private" /></ThemeProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'private: skin-1' }))
    expect(screen.getByRole('button', { name: 'private: skin-4' })).toBeInTheDocument()
    render(<ThemeProvider><ThemeControl label="new root" /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'new root: skin-4' })).toBeInTheDocument()
    expect(warning).toHaveBeenCalled()
  })

  it('uses a neutral class icon when a theme has no graphic assets', () => {
    localStorage.setItem('dnd_ui_theme', 'minimal-dark')
    const { container } = render(<ThemeProvider><RpgClassBanner classId="wizard" /></ThemeProvider>)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})
