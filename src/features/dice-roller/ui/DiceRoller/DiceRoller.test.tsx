import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiceRoller } from './DiceRoller'
import type { DiceEngineAdapter } from '../../engine/diceEngineTypes'

const createAdapter = (): DiceEngineAdapter => {
  return {
    initialize: vi.fn(async () => undefined),
    setScale: vi.fn(async () => undefined),
    setTheme: vi.fn(async () => undefined),
    roll: vi.fn<DiceEngineAdapter['roll']>(async () => [
      { type: 'd6', value: 4 },
      { type: 'd6', value: 2 },
    ]),
    clear: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.cookie = 'dnd_dice_skins=; Max-Age=0; Path=/'
  window.localStorage.clear()
})

describe('DiceRoller UI', () => {
  it('offers an optional home action without changing the standalone view', () => {
    const onHome = vi.fn()
    const { rerender } = render(<DiceRoller adapter={createAdapter()} />)
    expect(screen.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument()
    rerender(<DiceRoller adapter={createAdapter()} onHome={onHome} homeLabel="Главная" />)
    fireEvent.click(screen.getByRole('button', { name: 'Главная' }))
    expect(onHome).toHaveBeenCalledOnce()
  })

  it('adds dice, rolls, and shows engine results', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))

    expect(screen.getByLabelText('d6 quantity').textContent).toBe('2')
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))

    await waitFor(() => {
      expect(document.querySelector('.dice-result-reveal')).toHaveAttribute('aria-hidden', 'false')
    })
    expect(screen.getByRole('button', { name: 'Dismiss result, total 6' })).toBeInTheDocument()
    expect(adapter.roll).toHaveBeenCalledWith([
      { qty: 2, sides: 6 },
    ])
    expect(adapter.setScale).toHaveBeenCalledTimes(1)
    expect(vi.mocked(adapter.setScale).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(adapter.roll).mock.invocationCallOrder[0],
    )
    expect(screen.getByText('Total result')).toBeInTheDocument()
    expect(document.querySelector('.dice-result-total')).toHaveTextContent('6')
    expect(document.querySelector('.dice-result-values')).toBeNull()
    expect(document.querySelector('.dice-result-value')).toBeNull()
  })

  it('clears the selection', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d20' })).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add d20' }))
    expect(screen.getByText('1d20')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }))

    expect(screen.getByLabelText('d20 quantity').textContent).toBe('0')
    expect(screen.getByText('Choose dice')).toBeInTheDocument()
  })

  it('updates the selection summary after add and remove', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add d8' }))
    expect(screen.getByText('2d6 + 1d8')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Remove d6' }))
    expect(screen.getByText('1d6 + 1d8')).toBeInTheDocument()
  })

  it('keeps roll primary and blocks both actions while a roll is active', async () => {
    let finishRoll: ((results: { type: 'd6'; value: number }[]) => void) | undefined
    const adapter = createAdapter()
    vi.mocked(adapter.roll).mockImplementation(() => new Promise((resolve) => {
      finishRoll = resolve
    }))
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    const rollButton = screen.getByRole('button', { name: 'Roll Dice' })
    const clearButton = screen.getByRole('button', { name: 'Clear Selection' })
    expect(rollButton).toBeDisabled()
    expect(clearButton).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    expect(rollButton).toBeEnabled()
    expect(clearButton).toBeEnabled()

    fireEvent.click(rollButton)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Rolling…' })).toBeDisabled()
    })
    expect(clearButton).toBeDisabled()

    finishRoll?.([{ type: 'd6', value: 3 }])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeEnabled())
  })

  it('starts the result reveal only after the engine promise resolves', async () => {
    let finishRoll: ((results: { type: 'd6'; value: number }[]) => void) | undefined
    const adapter = createAdapter()
    vi.mocked(adapter.roll).mockImplementation(() => new Promise((resolve) => {
      finishRoll = resolve
    }))
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))

    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(screen.getByRole('button', { name: 'Rolling…' })).toBeDisabled()
    expect(document.querySelector('.dice-result-reveal')).toBeNull()

    finishRoll?.([{ type: 'd6', value: 4 }])
    await waitFor(() => {
      expect(document.querySelector('.dice-result-reveal')).toHaveAttribute('aria-hidden', 'false')
    })
    expect(document.querySelector('.dice-result-total')).toHaveTextContent('4')
  })

  it('hides the prior result before starting the next engine roll', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    await waitFor(() => {
      expect(document.querySelector('.dice-result-reveal')).toHaveAttribute('aria-hidden', 'false')
    })
    expect(adapter.roll).toHaveBeenCalledTimes(1)

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    expect(document.querySelector('.dice-result-reveal')).toHaveClass('is-hiding')
    expect(adapter.roll).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(299)
    })
    expect(adapter.roll).toHaveBeenCalledTimes(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(adapter.roll).toHaveBeenCalledTimes(2)
  })

  it('cancels the pending result reveal on clear and unmount', async () => {
    const adapter = createAdapter()
    const view = render(<DiceRoller adapter={adapter} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(document.querySelector('.dice-result-reveal')).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })
    expect(document.querySelector('.dice-result-reveal')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(vi.getTimerCount()).toBe(1)
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resizes the existing engine without reinitializing it', async () => {
    let handleResize: ResizeObserverCallback | undefined
    class CapturingResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        handleResize = callback
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', CapturingResizeObserver)
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => expect(adapter.initialize).toHaveBeenCalledTimes(1))
    handleResize?.([], {} as ResizeObserver)

    expect(adapter.resize).toHaveBeenCalledTimes(1)
    expect(adapter.initialize).toHaveBeenCalledTimes(1)
  })

  it('renders a compact dock slot with icon for every die type and no heading', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    for (const dice of ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']) {
      expect(screen.getByRole('button', { name: `Add ${dice}` })).toBeInTheDocument()
      expect(screen.getByLabelText(`${dice} quantity`)).toBeInTheDocument()
    }
    expect(document.querySelectorAll('.dice-slot .dice-icon')).toHaveLength(7)
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByText('Choose dice')).toBeInTheDocument()
    expect(document.querySelector('.dice-slot.is-selected')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Add d100' }))
    expect(document.querySelector('.dice-slot.is-selected')).toHaveTextContent('1')
  })

  it('shows selected dice and keeps add and remove actions explicit', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    const addDie = screen.getByRole('button', { name: 'Add d6' })
    const removeDie = screen.getByRole('button', { name: 'Remove d6' })
    expect(addDie).toHaveAttribute('aria-pressed', 'false')
    expect(removeDie).toBeDisabled()

    fireEvent.click(addDie)
    expect(addDie).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('d6 quantity')).toHaveTextContent('1')
    expect(removeDie).toBeEnabled()

    fireEvent.click(removeDie)
    expect(addDie).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('d6 quantity')).toHaveTextContent('0')
    expect(removeDie).toBeDisabled()
  })

  describe('skins', () => {
    const openSkins = async () => {
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
      })
      fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
      return screen.getByRole('group', { name: 'Dice and table skins' })
    }

    it('switches the dice theme through the adapter and marks it pressed', async () => {
      const adapter = createAdapter()
      render(<DiceRoller adapter={adapter} />)
      await openSkins()

      const diceSelect = screen.getByRole('combobox', { name: 'Dice' })
      expect(diceSelect).toHaveValue('hellforged')
      fireEvent.change(diceSelect, { target: { value: 'iceforged' } })

      await waitFor(() => expect(diceSelect).toHaveValue('iceforged'))
      expect(adapter.setTheme).toHaveBeenCalledWith('iceforged')
      expect(screen.getByRole('combobox', { name: 'Dice' })).toHaveValue('iceforged')
    })

    it('blocks Roll Dice while the new theme loads and re-enables it afterwards', async () => {
      let finishTheme: (() => void) | undefined
      const adapter = createAdapter()
      render(<DiceRoller adapter={adapter} />)
      await openSkins()
      vi.mocked(adapter.setTheme).mockImplementationOnce(() => new Promise<void>((resolve) => {
        finishTheme = resolve
      }))
      fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))

      fireEvent.change(screen.getByRole('combobox', { name: 'Dice' }), { target: { value: 'iceforged' } })
      expect(screen.getByRole('combobox', { name: 'Dice' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeDisabled()

      finishTheme?.()
      await waitFor(() => expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeEnabled())
    })

    it('keeps the previous theme and shows an error when the theme fails to load', async () => {
      const adapter = createAdapter()
      render(<DiceRoller adapter={adapter} />)
      await openSkins()
      vi.mocked(adapter.setTheme).mockRejectedValueOnce(new Error('Dice theme "iceforged" is unavailable'))
      fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))

      fireEvent.change(screen.getByRole('combobox', { name: 'Dice' }), { target: { value: 'iceforged' } })

      expect(await screen.findByRole('alert')).toHaveTextContent('Dice theme "iceforged" is unavailable')
      expect(screen.getByRole('combobox', { name: 'Dice' })).toHaveValue('hellforged')
      expect(screen.getByRole('combobox', { name: 'Dice' })).toBeEnabled()
      expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeEnabled()
    })

    it('applies the selected table field as a class on the arena', async () => {
      const adapter = createAdapter()
      render(<DiceRoller adapter={adapter} />)
      await openSkins()
      vi.mocked(adapter.setTheme).mockClear()

      const arena = document.getElementById('dice-arena')
      expect(arena).toHaveClass('dice-arena-field-plain')

      fireEvent.change(screen.getByRole('combobox', { name: 'Table' }), { target: { value: 'felt' } })
      expect(arena).toHaveClass('dice-arena-field-felt')
      expect(arena).not.toHaveClass('dice-arena-field-plain')
      expect(screen.getByRole('combobox', { name: 'Table' })).toHaveValue('felt')
      expect(adapter.setTheme).not.toHaveBeenCalled()
    })

    it('closes the panel on Escape', async () => {
      const adapter = createAdapter()
      render(<DiceRoller adapter={adapter} />)
      await openSkins()

      fireEvent.keyDown(screen.getByRole('group', { name: 'Dice and table skins' }), { key: 'Escape' })
      expect(screen.queryByRole('group', { name: 'Dice and table skins' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-expanded', 'false')
    })

    it('moves focus into settings, traps it, and restores it when closed', async () => {
      render(<DiceRoller adapter={createAdapter()} />)
      const trigger = screen.getByRole('button', { name: 'Settings' })
      fireEvent.click(trigger)

      const dialog = screen.getByRole('dialog', { name: 'Settings' })
      const closeButton = within(dialog).getByRole('button', { name: 'Close' })
      const buttons = within(dialog).getAllByRole('button')
      const lastButton = buttons[buttons.length - 1]

      expect(closeButton).toHaveFocus()
      fireEvent.keyDown(lastButton, { key: 'Tab' })
      expect(closeButton).toHaveFocus()
      fireEvent.keyDown(closeButton, { key: 'Escape' })

      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Settings' })).toBeNull())
      expect(trigger).toHaveFocus()
    })
  })
})

describe('roll grades', () => {
  const rollD20 = async (value: number) => {
    const adapter = createAdapter()
    vi.mocked(adapter.roll).mockResolvedValue([{ type: 'd20', value }])
    const soundPlayer = {
      playRollStart: vi.fn(),
      playDieSettled: vi.fn(),
      playRollGrade: vi.fn(),
      isEnabled: vi.fn(() => true),
      setEnabled: vi.fn(),
    }
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    render(<DiceRoller adapter={adapter} soundPlayer={soundPlayer} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add d20' })).toBeEnabled())

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Add d20' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(249)
    })
    // Nothing may give the result away before the reveal.
    expect(soundPlayer.playRollGrade).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    return { soundPlayer, vibrate, reveal: document.querySelector('.dice-result-reveal') }
  }

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it.each([
    [20, 'crit-success', 'Critical success'],
    [1, 'crit-fail', 'Critical fail'],
  ] as const)('celebrates a natural %i and marks it in history', async (value, grade, label) => {
    const { soundPlayer, vibrate, reveal } = await rollD20(value)

    expect(reveal).toHaveClass('is-visible', `is-grade-${grade}`)
    expect(reveal).toHaveAccessibleName(`Dismiss result, total ${value}, ${label}`)
    expect(soundPlayer.playRollGrade).toHaveBeenCalledExactlyOnceWith(grade)
    expect(vibrate).toHaveBeenCalledTimes(1)

    // Criticals outlive the ordinary two-second reveal.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3199)
    })
    expect(reveal).toHaveClass('is-visible')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(reveal).toHaveClass('is-hidden')

    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('group', { name: 'Roll history' })).toHaveTextContent(label)
  })

  it('names a high roll quietly, without vibration or a history mark', async () => {
    const { vibrate, reveal } = await rollD20(18)

    expect(reveal).toHaveClass('is-grade-high')
    expect(reveal).toHaveTextContent('High roll')
    expect(vibrate).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('group', { name: 'Roll history' })).not.toHaveTextContent('High roll')
  })
})

describe('UI skins', () => {
  const openSkinPanel = async () => {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    return screen.getByRole('group', { name: 'Dice and table skins' })
  }

  it('starts with Skin 1 by default', async () => {
    render(<DiceRoller adapter={createAdapter()} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    const root = screen.getByRole('main', { name: 'Dice Roller' })
    expect(root).toHaveClass('dice-roller', 'dice-roller--skin-1')
    expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeInTheDocument()
  })

  it('switches across skins without reloading the theme or resetting the selection', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)
    await openSkinPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))

    const themes = [
      { label: 'Skin 2', id: 'skin-2', accent: '#9b1c1c' },
      { label: 'Skin 3', id: 'skin-3', accent: '#c89b3c' },
      { label: 'Skin 4', id: 'skin-4', accent: '#b8894a' },
      { label: 'Skin 5', id: 'skin-5', accent: '#141413' },
      { label: 'Skin 6', id: 'skin-6', accent: '#22d3ee' },
      { label: 'Skin 1', id: 'skin-1', accent: '#7a3cf0' },
    ] as const

    const root = screen.getByRole('main', { name: 'Dice Roller' })
    const uiSelect = screen.getByRole('combobox', { name: 'UI' })
    vi.mocked(adapter.setTheme).mockClear()
    for (const theme of themes) {
      fireEvent.change(uiSelect, { target: { value: theme.id } })
      expect(root).toHaveClass(`dice-roller--${theme.id}`)
      expect(root.style.getPropertyValue('--dice-accent')).toBe(theme.accent)
      expect(uiSelect).toHaveValue(theme.id)
    }

    expect(adapter.setTheme).not.toHaveBeenCalled()
    expect(adapter.initialize).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('d6 quantity')).toHaveTextContent('1')
  })

  it('closes the Settings panel when clicking outside of it', async () => {
    render(<DiceRoller adapter={createAdapter()} />)
    await openSkinPanel()

    expect(screen.getByRole('group', { name: 'Dice and table skins' })).toBeInTheDocument()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    const arena = screen.getByRole('region', { name: 'Dice arena' })
    fireEvent.pointerDown(arena)
    fireEvent.click(arena)

    await waitFor(() => {
      expect(screen.queryByRole('group', { name: 'Dice and table skins' })).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('persists skin preferences in cookies across remounts', async () => {
    const first = render(<DiceRoller adapter={createAdapter()} />)
    await openSkinPanel()
    fireEvent.change(screen.getByRole('combobox', { name: 'Table' }), { target: { value: 'felt' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'UI' }), { target: { value: 'skin-3' } })
    first.unmount()

    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    expect(screen.getByRole('main', { name: 'Dice Roller' })).toHaveClass('dice-roller--skin-3')
    expect(document.getElementById('dice-arena')).toHaveClass('dice-arena-field-felt')
  })

  it('records rolls in history, persists them, and clears history', async () => {
    render(<DiceRoller adapter={createAdapter()} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d6' })).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))

    await waitFor(() => {
      expect(document.querySelector('.dice-result-total')).toHaveTextContent('6')
    })

    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeDisabled()
    const historyPanel = screen.getByRole('group', { name: 'Roll history' })
    expect(historyPanel).toHaveTextContent('2d6')
    expect(historyPanel).toHaveTextContent('6')

    fireEvent.click(screen.getByRole('button', { name: 'Clear history' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'Clear roll history?' })
    expect(historyPanel).toHaveTextContent('2d6')
    const cancelButton = within(confirmation).getByRole('button', { name: 'Cancel' })
    expect(cancelButton).toHaveFocus()
    fireEvent.click(cancelButton)
    expect(historyPanel).toHaveTextContent('2d6')

    fireEvent.click(screen.getByRole('button', { name: 'Clear history' }))
    const confirmDialog = screen.getByRole('alertdialog', { name: 'Clear roll history?' })
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Clear history' }))
    expect(historyPanel).toHaveTextContent('No rolls yet')
    expect(screen.getByRole('button', { name: 'History' })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeEnabled()
  })

  it('plays roll sounds through the injected sound player and toggles sound', async () => {
    const soundPlayer = {
      playRollStart: vi.fn(),
      playDieSettled: vi.fn(),
      isEnabled: vi.fn(() => true),
      setEnabled: vi.fn(),
    }
    const adapter = createAdapter()
    let notifyDieSettled: (() => void) | undefined
    adapter.onDieSettled = vi.fn((listener) => {
      notifyDieSettled = () => listener({ sides: 6, value: 3 })
      return () => undefined
    })
    render(<DiceRoller adapter={adapter} soundPlayer={soundPlayer} />)
    await openSkinPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Sound on' }))
    expect(soundPlayer.setEnabled).toHaveBeenCalledWith(false)

    fireEvent.click(screen.getByRole('button', { name: 'Add d6' }))
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }))
    await waitFor(() => {
      expect(soundPlayer.playRollStart).toHaveBeenCalledWith({ diceCount: 1, surface: 'plain' })
    })

    notifyDieSettled?.()
    expect(soundPlayer.playDieSettled).toHaveBeenCalledWith({ surface: 'plain' })
  })
})

