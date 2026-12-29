import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SheetSaveStatus } from './SheetSaveStatus'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SheetSaveStatus', () => {
  it('shows Saved briefly and then hides the toast', () => {
    vi.useFakeTimers()
    render(<SheetSaveStatus status="saved" error={null} onSave={vi.fn()} />)

    expect(screen.getByRole('status')).toHaveTextContent('Saved')
    act(() => { vi.advanceTimersByTime(1600) })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('keeps the retry action on error and shows a fresh toast after recovery', () => {
    vi.useFakeTimers()
    const onSave = vi.fn()
    const { rerender } = render(<SheetSaveStatus status="error" error="Storage unavailable" onSave={onSave} />)

    expect(screen.getByRole('button', { name: 'Retry save' })).toHaveAttribute('title', 'Storage unavailable')
    expect(screen.queryByRole('status')).toBeNull()

    rerender(<SheetSaveStatus status="saved" error={null} onSave={onSave} />)
    expect(screen.getByRole('status')).toHaveTextContent('Saved')
    act(() => { vi.advanceTimersByTime(1600) })
    expect(screen.queryByRole('status')).toBeNull()

    rerender(<SheetSaveStatus status="pending" error={null} onSave={onSave} />)
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })
})
