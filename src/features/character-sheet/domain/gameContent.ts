export const GAME_ITEM_CATEGORIES = ['spell', 'skill', 'ability', 'feature', 'trait', 'custom'] as const
export type GameItemCategory = (typeof GAME_ITEM_CATEGORIES)[number]

export type GameItemProperty = {
  name: string
  value: string
}

export type GameItemDefinition = {
  id: string
  name: string
  category: GameItemCategory
  source: { kind: 'preset' | 'custom'; id: string; name: string }
  type?: string
  icon?: string
  description?: string
  /** Player-defined grouping inside a category. */
  group?: string
  properties?: GameItemProperty[]
  requirements?: string
  effects?: string
  usage?: GameItemUsage
  /** When the player last saved a custom item; the newer copy wins. */
  updatedAt?: number
}

/** Every field is optional; an item without usage has no mechanics at all. */
export type GameItemUsage = {
  limit?: number
  /** Matched by name, so one definition works on any character. */
  cost?: { resource: string; amount: number }
  cooldown?: string
  condition?: string
  manualTracking?: boolean
  /** Recovery event ids of the active preset. */
  restoreOn?: string[]
}

/** A user-defined item on one character, together with its usage state. */
export type CharacterElement = {
  definition: GameItemDefinition
  used: number
  coolingDown?: boolean
  prepared?: boolean
}

export type RecoveryEvent = {
  id: string
  name: string
}

export type GameRulesPreset = {
  id: string
  name: string
  items: readonly GameItemDefinition[]
  recoveryEvents: readonly RecoveryEvent[]
  /** Which recovery events the two legacy recharge values stand for. */
  restEvents: { short: string; long: string }
}

export type GameCatalogFilter = {
  search?: string
  category?: GameItemCategory
  type?: string
  sourceKind?: GameItemDefinition['source']['kind']
}

export function filterGameCatalog(items: readonly GameItemDefinition[], filter: GameCatalogFilter): GameItemDefinition[] {
  const search = filter.search?.trim().toLocaleLowerCase()
  return items.filter((item) =>
    (!search || item.name.toLocaleLowerCase().includes(search)) &&
    (!filter.category || item.category === filter.category) &&
    (!filter.type || item.type === filter.type) &&
    (!filter.sourceKind || item.source.kind === filter.sourceKind),
  )
}
