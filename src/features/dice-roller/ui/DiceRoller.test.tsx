import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiceRoller } from './DiceRoller'
import type { DiceEngineAdapter } from '../engine/diceEngineTypes'

function createAdapter(): DiceEngineAdapter {
  return {
    initialize: vi.fn(async () => undefined),
    roll: vi.fn<DiceEngineAdapter['roll']>(async () => [
      { type: 'd6', value: 4 },
      { type: 'd6', value: 2 },
    ]),
    clear: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  }
}

afterEach(cleanup)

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
      expect(screen.getByText('Сумма')).toBeInTheDocument()
    })
    expect(adapter.roll).toHaveBeenCalledWith([
      { qty: 2, sides: 6 },
    ])
    expect(screen.getByText('Сумма').parentElement?.querySelector('strong')?.textContent).toBe('6')
  })

  it('clears the selection', async () => {
    const adapter = createAdapter()
    render(<DiceRoller adapter={adapter} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add d20' })).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add d20' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }))

    expect(screen.getByLabelText('d20 quantity').textContent).toBe('0')
  })
})
