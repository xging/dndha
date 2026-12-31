import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Input, Toggle } from '@/design-system'

describe('shared design system', () => {
  it('exposes loading buttons as busy and disabled', () => {
    render(<Button loading>Сохранить</Button>)

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveAttribute('aria-busy', 'true')
  })

  it('connects input errors to the field', () => {
    render(<Input label="Имя" error="Введите имя" aria-describedby="name-hint" />)

    expect(screen.getByRole('textbox', { name: 'Имя' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Имя' })).toHaveAccessibleDescription('Введите имя')
    expect(screen.getByRole('textbox', { name: 'Имя' })).toHaveAttribute(
      'aria-describedby',
      expect.stringContaining('name-hint'),
    )
  })

  it('reports the next switch state to its owner', () => {
    const onCheckedChange = vi.fn()
    render(<Toggle checked={false} label="Звук" onCheckedChange={onCheckedChange} />)

    fireEvent.click(screen.getByRole('switch', { name: 'Звук' }))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })
})
