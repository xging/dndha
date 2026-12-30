import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  BUILT_IN_CAMPAIGN_PACKS,
  resolveCampaignRules,
  type CampaignRulesPack,
  type ResolvedCampaignRules,
} from '../domain/campaignRules'
import {
  loadCampaignRulesStorage,
  saveCampaignRulesStorage,
} from '../services/campaignRulesStorage'

export type UseCampaignRulesResult = {
  packs: CampaignRulesPack[]
  customPackIds: string[]
  activePack: CampaignRulesPack
  activePackId: string
  resolvedActivePack: ResolvedCampaignRules
  packById: (id?: string | null) => CampaignRulesPack
  resolveById: (id?: string | null) => ResolvedCampaignRules
  selectPack: (id: string) => void
  importPack: (pack: CampaignRulesPack) => void
  removePack: (id: string) => void
}

export const useCampaignRules = (): UseCampaignRulesResult => {
  const [initialState] = useState(loadCampaignRulesStorage)
  const [customPacks, setCustomPacks] = useState<CampaignRulesPack[]>(initialState.customPacks)
  const [activePackId, setActivePackId] = useState(initialState.activePackId)

  useEffect(() => {
    saveCampaignRulesStorage({ customPacks, activePackId })
  }, [customPacks, activePackId])

  const packs = useMemo(() => {
    const byId = new Map<string, CampaignRulesPack>()
    for (const pack of BUILT_IN_CAMPAIGN_PACKS) byId.set(pack.id, pack)
    for (const pack of customPacks) byId.set(pack.id, pack)
    return [...byId.values()]
  }, [customPacks])

  const packById = useCallback(
    (id?: string | null) => packs.find((pack) => pack.id === id) ?? BASE_CAMPAIGN_PACK,
    [packs],
  )

  const activePack = packById(activePackId)

  const resolveById = useCallback(
    (id?: string | null) => resolveCampaignRules(packById(id)),
    [packById],
  )

  const resolvedActivePack = useMemo(
    () => resolveCampaignRules(activePack),
    [activePack],
  )

  const selectPack = useCallback(
    (id: string) => {
      if (packs.some((pack) => pack.id === id)) setActivePackId(id)
    },
    [packs],
  )

  const importPack = useCallback((pack: CampaignRulesPack) => {
    setCustomPacks((previous) => [
      ...previous.filter((entry) => entry.id !== pack.id),
      pack,
    ])
    setActivePackId(pack.id)
  }, [])

  const removePack = useCallback((id: string) => {
    setCustomPacks((previous) => previous.filter((entry) => entry.id !== id))
    setActivePackId((previous) => (previous === id ? BASE_CAMPAIGN_PACK_ID : previous))
  }, [])

  const customPackIds = useMemo(() => customPacks.map((pack) => pack.id), [customPacks])

  return {
    packs,
    customPackIds,
    activePack,
    activePackId: activePack.id,
    resolvedActivePack,
    packById,
    resolveById,
    selectPack,
    importPack,
    removePack,
  }
}
