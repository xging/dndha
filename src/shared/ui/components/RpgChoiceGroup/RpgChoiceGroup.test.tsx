import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RpgChoiceGroup } from './RpgChoiceGroup'

afterEach(cleanup)

describe('RpgChoiceGroup', () => {
  it('explains unavailable choices without invoking their action', () => {
    const onSelect = vi.fn()
    render(
      <RpgChoiceGroup
        label="Filters"
        selected="all"
        items={[
          { id: 'all', label: 'All' },
          { id: 'favorites', label: 'Favorites', disabled: true, disabledReason: 'Not available yet' },
        ]}
        onSelect={onSelect}
      />,
    )
    const unavailable = screen.getByRole('button', { name: 'Favorites. Not available yet' })
    expect(unavailable).toHaveAttribute('aria-disabled', 'true')
    unavailable.focus()
    expect(unavailable).toHaveFocus()
    fireEvent.click(unavailable)
    expect(onSelect).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(onSelect).toHaveBeenCalledWith('all')
  })

  it('marks the active navigation item as the current page', () => {
    render(<RpgChoiceGroup label="Navigation" selected="characters" variant="navigation" items={[{ id: 'characters', label: 'Characters' }]} />)
    expect(screen.getByRole('button', { name: 'Characters' })).toHaveAttribute('aria-current', 'page')
  })
})
