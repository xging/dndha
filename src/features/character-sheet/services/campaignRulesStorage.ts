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

export const loadCampaignRulesStorage = (storage?: StorageLike | null): CampaignRulesStorageState => {
  const store = storage === undefined ? defaultStorage() : storage
  if (!store) return freshDefaultState()
  try {
    const raw = store.getItem(CAMPAIGN_RULES_STORAGE_KEY)
    if (!raw) return freshDefaultState()
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const byId = new Map<string, CampaignRulesPack>()
    if (Array.isArray(parsed.customPacks)) {
      for (const entry of parsed.customPacks) {
        const { pack } = validateCampaignPack(entry)
        if (pack) byId.set(pack.id, pack)
      }
    }
    return {
      customPacks: [...byId.values()],
      activePackId:
        typeof parsed.activePackId === 'string' && parsed.activePackId
          ? parsed.activePackId
          : BASE_CAMPAIGN_PACK_ID,
    }
  } catch {
    return freshDefaultState()
  }
}

export const saveCampaignRulesStorage = (
  state: CampaignRulesStorageState,
  storage?: StorageLike | null,
): void => {
  const store = storage === undefined ? defaultStorage() : storage
  if (!store) return
  try {
    store.setItem(CAMPAIGN_RULES_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore write errors in restricted browser environments (private mode, quotas).
  }
}
