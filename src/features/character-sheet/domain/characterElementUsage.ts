import type { CharacterFeatureRecord, CharacterRecord } from './character'
import { characterResources } from './characterProfile'
import type { CharacterElement, GameItemDefinition, GameRulesPreset } from './gameContent'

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
