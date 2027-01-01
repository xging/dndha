import { describe, expect, it } from 'vitest'
import type { CampaignRulesPack } from '../domain/campaignRules'
import {
  CAMPAIGN_RULES_STORAGE_KEY,
  loadCampaignRulesStorage,
  readCampaignRulesStorage,
  saveCampaignRulesStorage,
  type CampaignRulesStorageState,
} from './campaignRulesStorage'

class FakeStorage {
  private readonly entries = new Map<string, string>()

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, value)
  }
}

const CUSTOM_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'dark-north',
  name: 'Dark North',
  version: 1,
  base: 'dnd-5e-2024',
  creation: { startingLevel: 3 },
}

describe('campaignRulesStorage', () => {
  it('returns the base default when nothing is stored', () => {
    const state = loadCampaignRulesStorage(new FakeStorage())
    expect(state).toEqual({ customPacks: [], activePackId: 'base-5e-2024' })
  })

  it('round-trips custom packs and the active id', () => {
    const storage = new FakeStorage()
    const state: CampaignRulesStorageState = {
      customPacks: [CUSTOM_PACK],
      activePackId: 'dark-north',
    }
    saveCampaignRulesStorage(state, storage)
    expect(loadCampaignRulesStorage(storage)).toEqual(state)
  })

  it('falls back to defaults on broken JSON', () => {
    const storage = new FakeStorage()
    storage.setItem(CAMPAIGN_RULES_STORAGE_KEY, '{broken')
    expect(loadCampaignRulesStorage(storage)).toEqual({
      customPacks: [],
      activePackId: 'base-5e-2024',
    })
  })

  it.each([
    '',
    '{}',
    JSON.stringify({ customPacks: [], activePackId: 42 }),
    JSON.stringify({ customPacks: [CUSTOM_PACK, CUSTOM_PACK], activePackId: CUSTOM_PACK.id }),
  ])('blocks changes when stored data is incomplete or ambiguous: %s', (raw) => {
    const storage = new FakeStorage()
    storage.setItem(CAMPAIGN_RULES_STORAGE_KEY, raw)
    expect(readCampaignRulesStorage(storage).ok).toBe(false)
    expect(storage.getItem(CAMPAIGN_RULES_STORAGE_KEY)).toBe(raw)
  })

  it('drops invalid packs, dedupes by id (last wins) and repairs the active id', () => {
    const storage = new FakeStorage()
    storage.setItem(
      CAMPAIGN_RULES_STORAGE_KEY,
      JSON.stringify({
        customPacks: [
          { formatVersion: 99, id: 'bad' },
          CUSTOM_PACK,
          { ...CUSTOM_PACK, name: 'Dark North v2', version: 2 },
        ],
        activePackId: 42,
      }),
    )
    const state = loadCampaignRulesStorage(storage)
    expect(state.customPacks).toHaveLength(1)
    expect(state.customPacks[0]).toMatchObject({ name: 'Dark North v2', version: 2 })
    expect(state.activePackId).toBe('base-5e-2024')
    expect(readCampaignRulesStorage(storage).ok).toBe(false)
  })
})
