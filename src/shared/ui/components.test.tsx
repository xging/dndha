import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button, IconButton, Input, Toggle } from '@/design-system'

afterEach(cleanup)

describe('shared design system', () => {
  it('exposes loading buttons as busy and disabled', () => {
    render(<Button loading>Сохранить</Button>)

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveAttribute('aria-busy', 'true')
  })

  it('renders an optional decorator before or after the button text', () => {
    const { rerender } = render(<Button decorator="+">Добавить</Button>)
    const button = screen.getByRole('button', { name: 'Добавить' })
    const decorator = screen.getByText('+')

    expect(decorator).toHaveAttribute('aria-hidden', 'true')
    expect(button.firstChild).toBe(decorator)

    rerender(<Button decorator="+" decoratorPosition="after">Добавить</Button>)
    expect(button.lastChild).toBe(screen.getByText('+'))

    rerender(<Button>Добавить</Button>)
    expect(screen.queryByText('+')).not.toBeInTheDocument()
  })

  it('enables animation only when requested, independently of the variant', () => {
    const { rerender } = render(<Button>Добавить</Button>)
    const button = screen.getByRole('button', { name: 'Добавить' })

    expect(button).toHaveClass('ds-button--primary')
    expect(button).not.toHaveClass('ds-button--animated')
    rerender(<Button variant="secondary" isAnimated>Добавить</Button>)
    expect(button).toHaveClass('ds-button--secondary', 'ds-button--animated')
    rerender(<Button variant="secondary" isAnimated={false}>Добавить</Button>)
    expect(button).not.toHaveClass('ds-button--animated')
  })

  it('forwards animation to icon buttons', () => {
    render(<IconButton icon="+" aria-label="Добавить" isAnimated />)

    expect(screen.getByRole('button', { name: 'Добавить' })).toHaveClass('ds-button--animated')
  })

  it('applies custom minimum dimensions and keeps fullWidth and other styles', () => {
    const { rerender } = render(
      <Button width={30} height={30} style={{ color: 'red' }}>Добавить</Button>,
    )
    const button = screen.getByRole('button', { name: 'Добавить' })

    expect(button).toHaveStyle({ width: 'max-content', minWidth: '30px', minHeight: '30px' })
    expect(button).toHaveStyle({ color: 'rgb(255, 0, 0)' })
    rerender(<Button width={30} height={30} fullWidth>Добавить</Button>)
    expect(button).toHaveStyle({ width: '100%', minWidth: '30px', minHeight: '30px' })
  })

  it('forwards custom dimensions to icon buttons', () => {
    render(<IconButton icon="+" aria-label="Добавить" width={30} height={30} />)

    expect(screen.getByRole('button', { name: 'Добавить' }))
      .toHaveStyle({ width: 'max-content', minWidth: '30px', minHeight: '30px' })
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
