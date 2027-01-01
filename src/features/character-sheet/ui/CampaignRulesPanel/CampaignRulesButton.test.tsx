import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BASE_CAMPAIGN_PACK, HEROIC_START_PACK } from '../../domain/campaignRules'
import { setLocale } from '../../i18n/useI18n'
import { CampaignRulesButton } from './CampaignRulesButton'

const renderButton = (activePackId = BASE_CAMPAIGN_PACK.id) => {
  render(
    <CampaignRulesButton
      packs={[BASE_CAMPAIGN_PACK, HEROIC_START_PACK]}
      activePackId={activePackId}
      customPackIds={[]}
      onSelect={vi.fn()}
      onImport={vi.fn()}
      onRemove={vi.fn()}
    />,
  )
}

afterEach(() => {
  cleanup()
  setLocale('en')
})

describe('CampaignRulesButton', () => {
  it('keeps the rules hidden until opened and returns focus on Escape', () => {
    renderButton()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const button = screen.getByRole('button', { name: 'Campaign rules' })
    button.focus()
    fireEvent.click(button)
    expect(screen.getByRole('dialog', { name: 'Campaign Rules' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close campaign rules' })).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it('closes from the close button and the backdrop, but not from inside the dialog', () => {
    renderButton()
    const button = screen.getByRole('button', { name: 'Campaign rules' })

    fireEvent.click(button)
    fireEvent.click(screen.getByRole('button', { name: 'Close campaign rules' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.mouseDown(screen.getByRole('dialog'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('presentation'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('names the active pack when it is not the base rules', () => {
    renderButton(HEROIC_START_PACK.id)
    expect(screen.getByRole('button', { name: 'Campaign rules: Heroic Start' })).toBeInTheDocument()
  })

  it('localizes the rules button without translating a custom pack name', () => {
    setLocale('ru')
    renderButton(HEROIC_START_PACK.id)
    expect(screen.getByRole('button', { name: 'Правила кампании: Heroic Start' })).toBeInTheDocument()
  })
})
