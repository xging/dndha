import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CAMPAIGN_RULES_STORAGE_KEY } from '../services/campaignRulesStorage'
import { useCampaignRules } from './useCampaignRules'

const pack = {
  formatVersion: 1 as const,
  id: 'my-campaign',
  name: 'My campaign',
  version: 1,
  base: 'dnd-5e-2024' as const,
}

afterEach(() => {
  cleanup()
  localStorage.removeItem(CAMPAIGN_RULES_STORAGE_KEY)
  vi.restoreAllMocks()
})

it('persists campaign changes before reporting success and restores them on remount', () => {
  const first = renderHook(() => useCampaignRules())
  act(() => expect(first.result.current.importPack(pack)).toBe(true))
  expect(first.result.current.activePackId).toBe(pack.id)
  first.unmount()

  const second = renderHook(() => useCampaignRules())
  expect(second.result.current.activePackId).toBe(pack.id)
  act(() => expect(second.result.current.removePack(pack.id)).toBe(true))
  expect(second.result.current.activePackId).toBe('base-5e-2024')
  expect(JSON.parse(localStorage.getItem(CAMPAIGN_RULES_STORAGE_KEY) ?? '')).toEqual({
    customPacks: [], activePackId: 'base-5e-2024',
  })
})

it('keeps state unchanged and blocks subsequent writes after storage fails', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const { result } = renderHook(() => useCampaignRules())
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })

  act(() => expect(result.current.importPack(pack)).toBe(false))
  expect(result.current.storageError).toBe(true)
  expect(result.current.activePackId).toBe('base-5e-2024')
  act(() => expect(result.current.importPack(pack)).toBe(false))
  expect(write).toHaveBeenCalledOnce()
  warning.mockRestore()
})
