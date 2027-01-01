import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeContext } from '../../../theme/ThemeContext'
import { findTheme } from '../../../theme/theme.registry'
import { RPG_CLASS_IDS } from '../RpgClassBanner/classBannerAssets'
import { RpgCharacterCard, type RpgCharacterCardProps } from './RpgCharacterCard'

afterEach(cleanup)

const props: RpgCharacterCardProps = {
  name: 'Aria', summary: 'Level 3 · Elf · Wizard', portrait: '/broken.png',
  currentHp: null, maxHp: null, hpLabel: 'HP', openLabel: 'Open Aria',
  favoriteLabel: 'Favorite', unavailableLabel: 'Not available yet',
  editLabel: 'Edit', duplicateLabel: 'Duplicate', deleteLabel: 'Delete',
}

describe('RpgCharacterCard', () => {
  it('uses the background matching each class ID and falls back for unknown classes', () => {
    const { container, rerender } = render(<RpgCharacterCard {...props} />)
    for (const id of RPG_CLASS_IDS) {
      rerender(<RpgCharacterCard {...props} classId={`class.${id}`} />)
      expect(container.querySelector<HTMLElement>('.ds-rpg-character__background > span')?.style.backgroundImage)
        .toContain(`${id}.webp`)
      expect(container.querySelector('.ds-rpg-character')).toHaveClass('ds-rpg-character--has-background')
      expect(container.querySelector('.ds-rpg-class-banner')).toBeNull()
    }
    rerender(<RpgCharacterCard {...props} classId="class.toString" />)
    expect(container.querySelector('.ds-rpg-character__background')).toBeNull()
    expect(container.querySelector('.ds-rpg-character')).not.toHaveClass('ds-rpg-character--has-background')
    rerender(<RpgCharacterCard {...props} classId={null} />)
    expect(container.querySelector('.ds-rpg-character__background')).toBeNull()
  })

  it('respects themes without class background assets', () => {
    const theme = findTheme('minimal-dark')!
    const fantasyTheme = findTheme('skin-1')!
    const customTheme = {
      ...fantasyTheme,
      assets: { ...fantasyTheme.assets, classCardBackgrounds: { wizard: '/custom-wizard.webp' } },
    }
    const { container, rerender } = render(
      <ThemeContext.Provider value={{ theme, themes: [theme], setTheme: vi.fn() }}>
        <RpgCharacterCard {...props} classId="wizard" />
      </ThemeContext.Provider>,
    )
    expect(container.querySelector('.ds-rpg-character__background')).toBeNull()
    rerender(
      <ThemeContext.Provider value={{ theme: customTheme, themes: [customTheme], setTheme: vi.fn() }}>
        <RpgCharacterCard {...props} classId="class.wizard" />
      </ThemeContext.Provider>,
    )
    expect(container.querySelector<HTMLElement>('.ds-rpg-character__background > span')?.style.backgroundImage)
      .toContain('/custom-wizard.webp')
  })

  it('falls back when the portrait fails and resets when the source changes', () => {
    const { container, rerender } = render(<RpgCharacterCard {...props} />)
    const image = container.querySelector('img')
    expect(image).not.toBeNull()
    fireEvent.error(image!)
    expect(container.querySelector('.ds-rpg-portrait > img')).toBeNull()
    expect(container.querySelector('.ds-rpg-portrait')).toBeInTheDocument()
    rerender(<RpgCharacterCard {...props} portrait="/new.png" />)
    expect(container.querySelector('.ds-rpg-portrait > img')).toHaveAttribute('src', '/new.png')
  })

  it('invokes only the corresponding provided action', () => {
    const onOpen = vi.fn()
    const onEdit = vi.fn()
    const onFavorite = vi.fn()
    const onDuplicate = vi.fn()
    const onDelete = vi.fn()
    const { container } = render(<RpgCharacterCard {...props} onOpen={onOpen} onEdit={onEdit} onFavorite={onFavorite} onDuplicate={onDuplicate} onDelete={onDelete} />)
    const actions = container.querySelector('.ds-rpg-character__actions')
    expect(actions).toContainElement(screen.getByRole('button', { name: 'Favorite' }))
    expect(actions).toContainElement(screen.getByRole('button', { name: 'Edit' }))
    for (const [label, action] of [
      ['Edit', onEdit], ['Favorite', onFavorite], ['Duplicate', onDuplicate], ['Delete', onDelete],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: label }))
      expect(action).toHaveBeenCalledOnce()
      expect(onOpen).not.toHaveBeenCalled()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Open Aria' }))
    expect(onOpen).toHaveBeenCalledOnce()
    fireEvent.click(container.querySelector('.ds-rpg-character')!)
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  it('keeps unavailable favorite in the action row without opening the card', () => {
    const onOpen = vi.fn()
    const { container } = render(<RpgCharacterCard {...props} onOpen={onOpen} />)
    const favorite = screen.getByRole('button', { name: 'Favorite. Not available yet' })
    expect(container.querySelector('.ds-rpg-character__actions')).toContainElement(favorite)
    expect(favorite).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(favorite)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('describes the character and health on the open button', () => {
    render(<RpgCharacterCard {...props} currentHp={4} maxHp={8} onOpen={() => {}} />)
    expect(screen.getByRole('button', { name: 'Open Aria' }))
      .toHaveAccessibleDescription('Level 3 · Elf · Wizard. HP: 4 / 8')
  })

  it('retains the full name, subclass and temporary health in the compact card', () => {
    const name = 'A very long character name'
    const summary = 'Level 3 · Elf · Wizard'
    render(<RpgCharacterCard {...props} name={name} openLabel={`Open ${name}`} summary={summary}
      subtitle="Evoker" currentHp={4} maxHp={8} temporaryHp={3} temporaryHpLabel="Temporary HP" onOpen={() => {}} />)
    expect(screen.getByText(name)).toHaveAttribute('title', name)
    expect(screen.getByText(`${summary} · Evoker`)).toHaveAttribute('title', `${summary} · Evoker`)
    expect(screen.getByRole('button', { name: `Open ${name}` }))
      .toHaveAccessibleDescription(`${summary}. Evoker. HP: 4 / 8. Temporary HP: 3`)
  })
})
