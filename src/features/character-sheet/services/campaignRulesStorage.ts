import {
  BASE_CAMPAIGN_PACK_ID,
  validateCampaignPack,
  type CampaignRulesPack,
} from '../domain/campaignRules'

export type CampaignRulesStorageState = {
  customPacks: CampaignRulesPack[]
  activePackId: string
}

export const CAMPAIGN_RULES_STORAGE_KEY = 'dnd-character-campaign-rules-v1'

export const DEFAULT_CAMPAIGN_RULES_STORAGE_STATE: CampaignRulesStorageState = {
  customPacks: [],
  activePackId: BASE_CAMPAIGN_PACK_ID,
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

const defaultStorage = (): StorageLike | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

const freshDefaultState = (): CampaignRulesStorageState => {
  return {
    customPacks: [],
    activePackId: DEFAULT_CAMPAIGN_RULES_STORAGE_STATE.activePackId,
  }
}

export const readCampaignRulesStorage = (
  storage?: StorageLike | null,
): { state: CampaignRulesStorageState; ok: boolean } => {
  const store = storage === undefined ? defaultStorage() : storage
  if (!store) {
    console.warn('Campaign rules storage is unavailable.')
    return { state: freshDefaultState(), ok: false }
  }
  try {
    const raw = store.getItem(CAMPAIGN_RULES_STORAGE_KEY)
    if (raw === null) return { state: freshDefaultState(), ok: true }
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Expected a campaign rules object')
    }
    const byId = new Map<string, CampaignRulesPack>()
    let ok = typeof parsed.activePackId === 'string' && parsed.activePackId.length > 0
    if (Array.isArray(parsed.customPacks)) {
      for (const entry of parsed.customPacks) {
        const { pack } = validateCampaignPack(entry)
        if (pack) {
          if (byId.has(pack.id)) ok = false
          byId.set(pack.id, pack)
        }
        else ok = false
      }
    } else {
      ok = false
    }
    if (!ok) console.warn('Campaign rules contain invalid data; changes are disabled.')
    return {
      state: {
        customPacks: [...byId.values()],
        activePackId:
          typeof parsed.activePackId === 'string' && parsed.activePackId
            ? parsed.activePackId
            : BASE_CAMPAIGN_PACK_ID,
      },
      ok,
    }
  } catch (error) {
    console.warn('Unable to read campaign rules; changes are disabled.', error)
    return { state: freshDefaultState(), ok: false }
  }
}

export const loadCampaignRulesStorage = (storage?: StorageLike | null): CampaignRulesStorageState =>
  readCampaignRulesStorage(storage).state

export const saveCampaignRulesStorage = (
  state: CampaignRulesStorageState,
  storage?: StorageLike | null,
): boolean => {
  const store = storage === undefined ? defaultStorage() : storage
  if (!store) {
    console.warn('Campaign rules storage is unavailable.')
    return false
  }
  try {
    store.setItem(CAMPAIGN_RULES_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch (error) {
    console.warn('Unable to save campaign rules.', error)
    return false
  }
}
