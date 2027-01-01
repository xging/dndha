import { useCallback, useMemo, useRef, useState } from 'react'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  BUILT_IN_CAMPAIGN_PACKS,
  resolveCampaignRules,
  type CampaignRulesPack,
  type ResolvedCampaignRules,
} from '../domain/campaignRules'
import {
  readCampaignRulesStorage,
  saveCampaignRulesStorage,
} from '../services/campaignRulesStorage'

export type UseCampaignRulesResult = {
  packs: CampaignRulesPack[]
  customPackIds: string[]
  activePack: CampaignRulesPack
  activePackId: string
  resolvedActivePack: ResolvedCampaignRules
  storageError: boolean
  packById: (id?: string | null) => CampaignRulesPack
  resolveById: (id?: string | null) => ResolvedCampaignRules
  selectPack: (id: string) => boolean
  importPack: (pack: CampaignRulesPack) => boolean
  removePack: (id: string) => boolean
}

export const useCampaignRules = (): UseCampaignRulesResult => {
  const [initialRead] = useState(readCampaignRulesStorage)
  const [state, setState] = useState(initialRead.state)
  const stateRef = useRef(state)
  const [storageError, setStorageError] = useState(!initialRead.ok)
  const storageErrorRef = useRef(!initialRead.ok)
  const { customPacks, activePackId } = state

  const persist = useCallback((next: typeof state): boolean => {
    if (storageErrorRef.current) return false
    if (!saveCampaignRulesStorage(next)) {
      storageErrorRef.current = true
      setStorageError(true)
      return false
    }
    stateRef.current = next
    setState(next)
    return true
  }, [])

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
      if (!packs.some((pack) => pack.id === id)) return false
      return persist({ ...stateRef.current, activePackId: id })
    },
    [packs, persist],
  )

  const importPack = useCallback((pack: CampaignRulesPack) => {
    return persist({
      customPacks: [...stateRef.current.customPacks.filter((entry) => entry.id !== pack.id), pack],
      activePackId: pack.id,
    })
  }, [persist])

  const removePack = useCallback((id: string) => {
    return persist({
      customPacks: stateRef.current.customPacks.filter((entry) => entry.id !== id),
      activePackId: stateRef.current.activePackId === id ? BASE_CAMPAIGN_PACK_ID : stateRef.current.activePackId,
    })
  }, [persist])

  const customPackIds = useMemo(() => customPacks.map((pack) => pack.id), [customPacks])

  return {
    packs,
    customPackIds,
    activePack,
    activePackId: activePack.id,
    resolvedActivePack,
    storageError,
    packById,
    resolveById,
    selectPack,
    importPack,
    removePack,
  }
}
