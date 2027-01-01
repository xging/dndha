import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelectionPicker } from './SelectionPicker'

afterEach(cleanup)

describe('SelectionPicker', () => {
  it('exposes descriptions and selects an option without submitting a form', () => {
    const onChange = vi.fn()
    const onSubmit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <SelectionPicker label="Class" value="" onChange={onChange} options={[
          { id: '', label: 'None' },
          { id: 'wizard', label: 'Wizard', description: 'Hit die d6' },
        ]} />
      </form>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Class: None' }))
    const dialog = screen.getByRole('dialog', { name: 'Choose Class' })
    const option = within(dialog).getByRole('button', { name: 'Wizard' })
    expect(option).toHaveAccessibleDescription('Hit die d6')
    fireEvent.click(option)
    expect(onChange).toHaveBeenCalledWith('wizard')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(dialog).not.toHaveAttribute('open')
  })

  it('keeps modal keyboard events from reaching an enclosing dialog', () => {
    const onKeyDown = vi.fn()
    render(
      <div onKeyDown={onKeyDown}>
        <SelectionPicker label="Class" value="" onChange={vi.fn()} options={[{ id: '', label: 'None' }]} />
      </div>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Class: None' }))
    const dialog = screen.getByRole('dialog', { name: 'Choose Class' })
    fireEvent.keyDown(dialog, { key: 'Escape' })
    fireEvent.keyDown(dialog, { key: 'Tab' })
    expect(onKeyDown).not.toHaveBeenCalled()
  })
})
