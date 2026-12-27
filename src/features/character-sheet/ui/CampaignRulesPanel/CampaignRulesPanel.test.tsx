import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BASE_CAMPAIGN_PACK,
  HEROIC_START_PACK,
  serializeCampaignPack,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import { CampaignRulesPanel } from './CampaignRulesPanel'

const CUSTOM_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'dark-north',
  name: 'Dark North',
  version: 2,
  base: 'dnd-5e-2024',
  creation: { startingLevel: 3, startingGold: 150 },
}

function renderPanel(overrides: Partial<Parameters<typeof CampaignRulesPanel>[0]> = {}) {
  const props = {
    packs: [BASE_CAMPAIGN_PACK, HEROIC_START_PACK, CUSTOM_PACK],
    activePackId: 'base-5e-2024',
    customPackIds: ['dark-north'],
    onSelect: vi.fn(),
    onImport: vi.fn(),
    onRemove: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<CampaignRulesPanel {...props} />)
  return props
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('CampaignRulesPanel', () => {
  it('lists packs, downloads the active pack JSON and copies it', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url')
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    renderPanel()
    expect(screen.getByLabelText('Campaign rules pack')).toHaveValue('base-5e-2024')

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }))
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('status')).toHaveTextContent('base-5e-2024-campaign-rules.json')

    fireEvent.click(screen.getByRole('button', { name: 'Copy JSON' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    expect(writeText.mock.calls[0]?.[0]).toBe(serializeCampaignPack(BASE_CAMPAIGN_PACK))
    expect(await screen.findByRole('status')).toHaveTextContent('copied')
  })

  it('shows field errors for an invalid import and does not offer apply', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: /Import JSON/ }))
    fireEvent.change(screen.getByLabelText('Campaign rules JSON'), {
      target: { value: '{"formatVersion":2,"id":"x","name":"X","version":1,"base":"dnd-5e-2024"}' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check JSON' }))
    expect(screen.getByRole('alert')).toHaveTextContent('formatVersion: Expected 1.')
    expect(screen.queryByRole('button', { name: 'Apply import' })).not.toBeInTheDocument()
  })

  it('previews differences for a valid import and applies it', async () => {
    const props = renderPanel()
    fireEvent.click(screen.getByRole('button', { name: /Import JSON/ }))
    fireEvent.change(screen.getByLabelText('Campaign rules JSON'), {
      target: { value: serializeCampaignPack(CUSTOM_PACK) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check JSON' }))
    expect(screen.getByText('Starting level: 3 (base 1)')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Apply import' }))
    expect(props.onImport).toHaveBeenCalledWith(expect.objectContaining({ id: 'dark-north' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Imported “Dark North”')
  })

  it('shows remove only for imported packs and reports copy failures', async () => {
    const props = renderPanel({ activePackId: 'dark-north' })
    expect(screen.getByRole('button', { name: 'Remove imported pack' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove imported pack' }))
    expect(props.onRemove).toHaveBeenCalledWith('dark-north')

    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    fireEvent.click(screen.getByRole('button', { name: 'Copy JSON' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Copy failed')

    // The JSON is offered for manual copying, already focused and selected.
    const manual = screen.getByLabelText<HTMLTextAreaElement>('Campaign JSON to copy')
    expect(manual).toHaveValue(serializeCampaignPack(CUSTOM_PACK))
    expect(manual).toHaveFocus()
    expect(manual.selectionEnd - manual.selectionStart).toBe(manual.value.length)
  })
})
