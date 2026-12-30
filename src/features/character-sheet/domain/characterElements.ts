import type { CharacterFeatureRecord, CharacterRecord } from './character'
import { characterResources, isSkillRecorded } from './characterProfile'
import type { CharacterElement, GameItemDefinition, GameRulesPreset } from './gameContent'
import { getFeatureSubclassId } from '../compendium/compactLibrary'

/**
 * The single place that knows how catalog items map onto a character record.
 * Preset content keeps using the legacy fields (spells, skills, features) so
 * existing rules and saved characters keep working; user content lives in `elements`.
 */

export type CatalogEntry = {
  definition: GameItemDefinition
  onCharacter: boolean
  /** Preset content some characters always have, e.g. the skill list of a legacy sheet. */
  removable: boolean
}

const PLAYER_SOURCE = { kind: 'custom', id: 'player', name: 'My content' } as const

const featureDefinition = (feature: CharacterFeatureRecord, preset: GameRulesPreset): GameItemDefinition => {
  const custom = feature.source === 'custom'
  return {
    id: feature.id,
    name: feature.name,
    category: custom ? 'ability' : feature.source === 'species' ? 'trait' : 'feature',
    source: custom ? PLAYER_SOURCE : { kind: 'preset', id: preset.id, name: preset.name },
    type: custom ? undefined : feature.source,
    description: feature.description,
    ...((feature.maxUses !== null || feature.recharge) && {
      usage: {
        ...(feature.maxUses !== null && { limit: feature.maxUses }),
        ...(feature.recharge && { restoreOn: [preset.restEvents[feature.recharge]] }),
      },
    }),
  }
}

const legacyCustomSpell = (spellId: string, custom: NonNullable<CharacterRecord['spells'][number]['custom']>): GameItemDefinition => {
  return {
    id: spellId,
    name: custom.name,
    category: 'spell',
    source: PLAYER_SOURCE,
    description: custom.description,
    ...(custom.level != null && { properties: [{ name: 'Level', value: String(custom.level) }] }),
  }
}

export const findCharacterFeature = (character: CharacterRecord, item: GameItemDefinition) => {
  return character.features.find((feature) => feature.id === item.id)
}

export const buildCatalog = (
  character: CharacterRecord,
  preset: GameRulesPreset,
  characterItems: readonly GameItemDefinition[],
  library: readonly GameItemDefinition[],
): CatalogEntry[] => {
  const entries = new Map<string, CatalogEntry>()
  const matched = new Set<CharacterFeatureRecord>()
  const put = (definition: GameItemDefinition, onCharacter: boolean, removable = true) =>
    entries.set(`${definition.category}:${definition.id}`, { definition, onCharacter, removable })

  for (const item of preset.items) {
    if (item.category === 'spell') put(item, character.spells.some((spell) => spell.spellId === item.id))
    else if (item.category === 'skill') {
      const recorded = isSkillRecorded(character, item.id)
      put(item, recorded, !recorded || Boolean(character.setup))
    } else {
      const feature = findCharacterFeature(character, item)
      if (feature) matched.add(feature)
      put(item, Boolean(feature))
    }
  }
  for (const item of characterItems) {
    const feature = findCharacterFeature(character, item)
    if (feature) matched.add(feature)
    put(item, Boolean(feature))
  }
  for (const item of library) {
    if (!character.elements?.some(({ definition }) => definition.id === item.id)) put(item, false)
  }
  for (const spell of character.spells) {
    if (spell.custom) put(legacyCustomSpell(spell.spellId, spell.custom), true)
    if (spell.definition) put(spell.definition, true)
  }
  for (const feature of character.features) {
    const owner = feature.source === 'subclass' ? getFeatureSubclassId(feature.id) : undefined
    if (owner && owner !== character.subclassId) continue
    if (!matched.has(feature)) put(featureDefinition(feature, preset), true)
  }
  for (const element of character.elements ?? []) put(element.definition, true)
  // Turning ready-made content off only stops offering it; what the character has stays.
  return [...entries.values()].filter(({ definition, onCharacter }) =>
    onCharacter || definition.source.kind === 'custom' || character.contentPreset !== 'none')
}

/** Updates a spell snapshot without moving or resetting its selection state. */
export const saveCharacterSpell = (character: CharacterRecord, item: GameItemDefinition): CharacterRecord => {
  return {
    ...character,
    spells: character.spells.map((spell) => spell.spellId === item.id
      ? {
        ...spell, definition: item,
        ...(spell.upgradeLevel !== undefined && !item.upgrades?.some(({ level }) => level === spell.upgradeLevel) &&
          { upgradeLevel: undefined }),
      } : spell),
  }
}

export const addToCharacter = (character: CharacterRecord, item: GameItemDefinition): CharacterRecord => {
  if (item.source.kind === 'custom') {
    if (character.elements?.some(({ definition }) => definition.id === item.id)) return character
    return { ...character, elements: [...(character.elements ?? []), { definition: item, used: 0 }] }
  }
  if (item.category === 'spell') {
    if (character.spells.some((spell) => spell.spellId === item.id)) return character
    return { ...character, spells: [...character.spells, { spellId: item.id, prepared: false }] }
  }
  if (item.category === 'skill') {
    if (isSkillRecorded(character, item.id)) return character
    if (character.ruleset === 'free' && character.free) {
      return { ...character, free: { ...character.free, skillBonuses: { ...character.free.skillBonuses, [item.id]: 0 } } }
    }
    return { ...character, skills: [...character.skills, { skillId: item.id, proficiency: 'none', customBonus: 0 }] }
  }
  if (findCharacterFeature(character, item)) return character
  const limit = item.usage?.limit ?? null
  return {
    ...character,
    features: [...character.features, {
      id: item.id,
      source: (item.type ?? 'custom') as CharacterFeatureRecord['source'],
      name: item.name,
      description: item.description ?? '',
      maxUses: limit,
      usesRemaining: limit,
      recharge: null,
    }],
  }
}

export const removeFromCharacter = (character: CharacterRecord, item: GameItemDefinition): CharacterRecord => {
  const next: CharacterRecord = {
    ...character,
    ...(character.elements && { elements: character.elements.filter(({ definition }) => definition.id !== item.id) }),
    ...(item.category === 'spell' && character.concentrationSpellId === item.id && { concentrationSpellId: null }),
  }
  if (item.category === 'spell') next.spells = character.spells.filter((spell) => spell.spellId !== item.id)
  else if (item.category === 'skill') {
    next.skills = character.skills.filter((skill) => skill.skillId !== item.id)
    if (character.free) {
      const skillBonuses = { ...character.free.skillBonuses }
      delete skillBonuses[item.id]
      next.free = { ...character.free, skillBonuses }
    }
  } else {
    const feature = findCharacterFeature(character, item)
    next.features = character.features.filter((entry) => entry !== feature)
  }
  return next
}

/**
 * Stores a created or edited custom item on the character. A legacy custom entry
 * moves into `elements` here, on the player's explicit save, keeping its state.
 */
export const saveCustomElement = (character: CharacterRecord, item: GameItemDefinition): CharacterRecord => {
  const elements = character.elements ?? []
  const limit = item.usage?.limit
  const existing = elements.find(({ definition }) => definition.id === item.id)
  if (existing) {
    return {
      ...character,
      elements: elements.map((element) => element !== existing ? element : {
        ...element,
        definition: item,
        used: limit === undefined ? element.used : Math.min(element.used, limit),
        ...(element.upgradeLevel !== undefined && !item.upgrades?.some(({ level }) => level === element.upgradeLevel) &&
          { upgradeLevel: undefined }),
        ...(!item.usage?.cooldown && { coolingDown: false }),
      }),
    }
  }
  const spell = character.spells.find((entry) => entry.spellId === item.id && entry.custom)
  const feature = character.features.find((entry) => entry.id === item.id && entry.source === 'custom')
  const used = feature?.maxUses != null ? feature.maxUses - (feature.usesRemaining ?? feature.maxUses) : 0
  return {
    ...character,
    spells: spell ? character.spells.filter((entry) => entry !== spell) : character.spells,
    features: feature ? character.features.filter((entry) => entry !== feature) : character.features,
    elements: [...elements, {
      definition: item,
      used: limit === undefined ? used : Math.min(used, limit),
      ...(spell?.prepared && { prepared: true }),
    }],
  }
}

export type ElementStatus =
  | { kind: 'ready' }
  | { kind: 'cooldown' }
  | { kind: 'no-uses' }
  | { kind: 'no-resource'; resource: string }

const costResource = (character: CharacterRecord, resourceName: string) => {
  const name = resourceName.trim().toLocaleLowerCase()
  return characterResources(character).find((resource) => resource.name.trim().toLocaleLowerCase() === name)
}

export const elementStatus = (character: CharacterRecord, element: CharacterElement): ElementStatus => {
  const { limit, cost } = element.definition.usage ?? {}
  if (element.coolingDown) return { kind: 'cooldown' }
  if (limit !== undefined && element.used >= limit) return { kind: 'no-uses' }
  if (cost && (costResource(character, cost.resource)?.current ?? 0) < cost.amount) {
    return { kind: 'no-resource', resource: cost.resource }
  }
  return { kind: 'ready' }
}

export const isUsable = (item: GameItemDefinition) => {
  const usage = item.usage
  return Boolean(usage && (usage.limit !== undefined || usage.cost || usage.cooldown || usage.manualTracking))
}

const updateElement = (
  character: CharacterRecord,
  id: string,
  change: (element: CharacterElement) => CharacterElement,
): CharacterRecord => {
  return {
    ...character,
    elements: character.elements?.map((element) => element.definition.id === id ? change(element) : element),
  }
}

export const spendElement = (character: CharacterRecord, id: string): CharacterRecord => {
  const element = character.elements?.find(({ definition }) => definition.id === id)
  if (!element || elementStatus(character, element).kind !== 'ready') return character
  const { cooldown, cost } = element.definition.usage ?? {}
  const next = updateElement(character, id, (current) => ({
    ...current, used: current.used + 1, ...(cooldown && { coolingDown: true }),
  }))
  const resource = cost && costResource(character, cost.resource)
  if (!cost || !resource) return next
  const resources = characterResources(character).map((entry) =>
    entry.id === resource.id ? { ...entry, current: entry.current - cost.amount } : entry)
  return next.ruleset === 'free' && next.free
    ? { ...next, free: { ...next.free, resources } }
    : { ...next, resources }
}

/** Gives back a use; spent resources are adjusted on the resource itself. */
export const restoreUse = (character: CharacterRecord, id: string): CharacterRecord => {
  return updateElement(character, id, (element) => ({
    ...element, used: Math.max(0, element.used - 1), coolingDown: false,
  }))
}

export const markReady = (character: CharacterRecord, id: string): CharacterRecord => {
  return updateElement(character, id, (element) => ({ ...element, coolingDown: false }))
}

const restoredFeature = (feature: CharacterFeatureRecord, events: readonly string[], preset: GameRulesPreset) => {
  return Boolean(feature.recharge && events.includes(preset.restEvents[feature.recharge]))
}

export const restoredNames = (
  character: CharacterRecord, events: readonly string[], preset: GameRulesPreset,
): string[] => {
  return [
    ...character.features.filter((feature) => restoredFeature(feature, events, preset)),
    ...(character.elements?.map(({ definition }) => definition)
      .filter((definition) => definition.usage?.restoreOn?.some((event) => events.includes(event))) ?? []),
  ].map(({ name }) => name)
}

/** Recovery without game rules: only spent uses come back, HP and resources stay. */
export const restoreAllUses = (
  character: CharacterRecord, events: readonly string[], preset: GameRulesPreset,
): CharacterRecord => {
  return restoreElements({
    ...character,
    features: character.features.map((feature) => restoredFeature(feature, events, preset)
      ? { ...feature, usesRemaining: feature.maxUses } : feature),
  }, events)
}

export const restoreElements = (character: CharacterRecord, events: readonly string[]): CharacterRecord => {
  if (!character.elements?.length) return character
  return {
    ...character,
    elements: character.elements.map((element) =>
      element.definition.usage?.restoreOn?.some((event) => events.includes(event))
        ? { ...element, used: 0, coolingDown: false }
        : element),
  }
};
