import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RpgCharacterPortrait } from './RpgCharacterPortrait'

afterEach(cleanup)

describe('RpgCharacterPortrait', () => {
  it('uses the placeholder for a missing or failed portrait and loads a replacement', () => {
    const { container, rerender } = render(<RpgCharacterPortrait src="/broken.png" />)
    const image = container.querySelector('img')
    expect(image).not.toBeNull()
    fireEvent.error(image!)
    expect(container.querySelector('img')).toBeNull()
    rerender(<RpgCharacterPortrait src="/replacement.png" />)
    const replacement = container.querySelector('img')
    expect(replacement).toHaveAttribute('src', '/replacement.png')
    fireEvent.load(replacement!)
    expect(replacement).toHaveClass('is-loaded')
  })

  it('shows a loading indicator when requested', () => {
    const { container } = render(<RpgCharacterPortrait loading />)
    expect(container.querySelector('.ds-rpg-portrait__loading')).toBeInTheDocument()
  })
})
