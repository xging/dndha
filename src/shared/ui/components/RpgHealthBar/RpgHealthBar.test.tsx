import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RpgHealthBar } from './RpgHealthBar'

afterEach(cleanup)

describe('RpgHealthBar', () => {
  it('distinguishes unconfigured HP from a real zero maximum', () => {
    const { rerender } = render(<RpgHealthBar label="HP" current={null} max={null} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    rerender(<RpgHealthBar label="HP" current={0} max={0} />)
    expect(screen.getByText('0 / 0')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('presents temporary HP separately and bounds progress to its maximum', () => {
    render(<RpgHealthBar label="HP" current={15} max={10} temporary={4} temporaryLabel="Temporary HP" />)
    expect(screen.getByText('Temporary HP: +4')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'HP' })).toHaveAttribute('aria-valuenow', '10')
    expect(screen.getByText('15 / 10')).toBeInTheDocument()
  })

  it('keeps the health label accessible when displaying a heart', () => {
    const { container } = render(<RpgHealthBar label="HP" labelVariant="heart" current={5} max={10} />)
    expect(container.querySelector('.ds-rpg-health__heart')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('HP')).toHaveClass('ds-rpg-health__visually-hidden')
    expect(screen.getByRole('progressbar', { name: 'HP' })).toHaveAttribute('aria-valuenow', '5')
    expect(screen.getByText('5 / 10')).toBeInTheDocument()
  })

  it('keeps the temporary HP label available in the compact presentation', () => {
    render(<RpgHealthBar label="HP" labelVariant="heart" compact current={5} max={10} temporary={4} temporaryLabel="Temporary HP" />)
    expect(screen.getByText('+4')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Temporary HP: +4')).toHaveClass('ds-rpg-health__visually-hidden')
    expect(screen.getByRole('progressbar', { name: 'HP' })).toHaveAttribute('aria-valuenow', '5')
  })
})
