import { afterEach, describe, expect, it, vi } from 'vitest'
import { serializeCampaignPack, type CampaignRulesPack } from '../domain/campaignRules'
import { downloadCampaignPack } from './campaignRulesTransfer'

const PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'dark-north',
  name: 'Dark North',
  version: 1,
  base: 'dnd-5e-2024',
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('downloadCampaignPack', () => {
  it('downloads the serialized pack with the campaign-rules file name', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:mock-url')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const holder: { el: HTMLAnchorElement | null } = { el: null }
    const originalAppend = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
      holder.el = node as HTMLAnchorElement
      return originalAppend(node)
    })

    downloadCampaignPack(PACK)

    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(holder.el).not.toBeNull()
    expect(holder.el?.download).toBe('dark-north-campaign-rules.json')
    expect(holder.el?.href).toContain('blob:mock-url')
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    const blob = createObjectURL.mock.calls[0]?.[0]
    if (!blob) throw new Error('createObjectURL was not called with a Blob')
    expect(blob.type).toContain('application/json')
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsText(blob)
    })
    expect(text).toBe(serializeCampaignPack(PACK))
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
