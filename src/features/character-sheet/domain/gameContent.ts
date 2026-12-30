export const GAME_ITEM_CATEGORIES = ['spell', 'skill', 'ability', 'feature', 'trait', 'custom'] as const
export type GameItemCategory = (typeof GAME_ITEM_CATEGORIES)[number]

export type GameEntityOption = { id: string; name: string }

export type GameItemProperty = {
  name: string
  value: string
}

export type GameItemProgression = {
  level: number
  damage?: string
  range?: string
  duration?: string
  targets?: string
  effects?: string
  custom?: string
}

export const itemSpellLevel = (item: GameItemDefinition): number | null => {
  const text = item.properties?.find(({ name }) => name === 'Level')?.value.trim()
  if (!text) return null
  const level = Number(text)
  return Number.isSafeInteger(level) && level >= 0 ? level : null
}

export type GameItemDefinition = {
  id: string
  name: string
  category: GameItemCategory
  source: { kind: 'preset' | 'custom'; id: string; name: string; reviewStatus?: 'needs_source_review' }
  type?: string
  icon?: string
  description?: string
  /** Existing D&D entities use ids; custom campaign entities are also supported. */
  classIds?: string[]
  speciesIds?: string[]
  /** Explicit association mode for custom content. Empty ids are represented as all/none. */
  classAssociation?: 'all' | 'specific' | 'none'
  speciesAssociation?: 'all' | 'specific' | 'none'
  /** Alias for speciesAssociation used by user-facing race terminology. */
  raceIds?: string[]
  raceAssociation?: 'all' | 'specific' | 'none'
  /** Optional recommendation threshold, not an enforced selection restriction. */
  recommendedLevel?: number
  /** Player-defined grouping inside a category. */
  group?: string
  properties?: GameItemProperty[]
  requirements?: string
  effects?: string
  /** Player-defined upgrade choices and character-level thresholds. */
  upgrades?: GameItemProgression[]
  scaling?: GameItemProgression[]
  usage?: GameItemUsage
  /** When the player last saved this definition. */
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
  upgradeLevel?: number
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
  classRecommendationEligible?: (item: GameItemDefinition, character: { classId: string; level: number }) => boolean
}

export type GameCatalogFilter = {
  search?: string
  category?: GameItemCategory
  type?: string
  sourceKind?: GameItemDefinition['source']['kind']
  classId?: string
  raceId?: string
  level?: number
}

export const filterGameCatalog = (items: readonly GameItemDefinition[], filter: GameCatalogFilter): GameItemDefinition[] => {
  const search = filter.search?.trim().toLocaleLowerCase()
  return items.filter((item) =>
    (!search || item.name.toLocaleLowerCase().includes(search)) &&
    (!filter.category || item.category === filter.category) &&
    (!filter.type || item.type === filter.type) &&
    (!filter.sourceKind || item.source.kind === filter.sourceKind) &&
    (filter.level === undefined || (item.category === 'spell' && itemSpellLevel(item) === filter.level)) &&
    (!filter.classId || item.classAssociation === 'all' ||
      (item.classAssociation !== 'none' && (item.classIds?.includes(filter.classId) ?? false))) &&
    (!filter.raceId ||
      ((item.raceAssociation ?? item.speciesAssociation) === 'all') ||
      ((item.raceAssociation ?? item.speciesAssociation) !== 'none' &&
        ((item.raceIds ?? item.speciesIds)?.includes(filter.raceId) ?? false))),
  )
}

export const itemMatchesClass = (item: GameItemDefinition, classId: string): boolean => {
  if (item.classAssociation === 'none') return true
  const ids = item.classIds ?? []
  if (item.classAssociation === 'all' || ids.length === 0) return true
  return ids.includes(classId)
}

export const itemMatchesRace = (item: GameItemDefinition, raceId: string): boolean => {
  if (item.raceAssociation === 'none' || item.speciesAssociation === 'none') return true
  const ids = item.raceIds ?? item.speciesIds ?? []
  if (item.raceAssociation === 'all' || item.speciesAssociation === 'all' || ids.length === 0) return true
  return ids.includes(raceId)
}

export type CatalogRecommendation = {
  recommended: boolean
  reasons: CatalogRecommendationReason[]
}

export type CatalogRecommendationReason =
  | 'class' | 'race' | 'suggestedSpell' | 'raceTrait' | 'classFeature' | 'subclass'

export const catalogRecommendation = (
  item: GameItemDefinition,
  character: { classId: string; speciesId: string; level?: number },
  suggestedSpellIds: ReadonlySet<string> = new Set(),
  classEligible = true,
): CatalogRecommendation => {
  const reasons: CatalogRecommendationReason[] = []
  if (item.recommendedLevel !== undefined &&
      (character.level === undefined || character.level < item.recommendedLevel)) {
    return { recommended: false, reasons }
  }
  const classIds = item.classIds ?? []
  const raceIds = item.raceIds ?? item.speciesIds ?? []

  if (classEligible && character.classId && classIds.includes(character.classId)) {
    reasons.push('class')
  }
  if (character.speciesId && raceIds.includes(character.speciesId)) {
    reasons.push('race')
  }
  if (classEligible && item.category === 'spell' && suggestedSpellIds.has(item.id)) {
    if (!reasons.includes('class')) reasons.push('suggestedSpell')
  }
  if (item.category === 'trait' && item.type === 'species' && character.speciesId &&
    item.id.startsWith(`species-${character.speciesId}-`)) {
    if (!reasons.includes('race')) reasons.push('raceTrait')
  }
  if (item.category === 'feature' && item.type === 'class' && character.classId &&
    item.id.startsWith(`class-${character.classId}-`)) {
    if (!reasons.includes('class')) reasons.push('classFeature')
  }
  if (item.category === 'feature' && item.type === 'subclass') {
    reasons.push('subclass')
  }
  return { recommended: reasons.length > 0, reasons: [...new Set(reasons)] }
};
