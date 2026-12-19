import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiceRoller } from './DiceRoller'
import type { DiceEngineAdapter } from '../engine/diceEngineTypes'

function createAdapter(): DiceEngineAdapter {
  return {
    initialize: vi.fn(async () => undefined),
    setScale: vi.fn(async () => undefined),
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
})

describe('DiceRoller UI', () => {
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
    expect(screen.getByText('Выберите кубики')).toBeInTheDocument()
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
    expect(screen.queryByText('Соберите набор')).toBeNull()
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
})
