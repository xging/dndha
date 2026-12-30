import type { AbilityId } from '../domain/character'

const ABILITIES: Record<string, AbilityId> = {
  strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha',
  сила: 'str', ловкость: 'dex', телосложение: 'con', интеллект: 'int', мудрость: 'wis', харизма: 'cha',
}

export const compactAbility = (value: string): AbilityId => {
  const ability = ABILITIES[value.toLowerCase()]
  if (!ability) throw new Error(`Unknown ability in compact library: ${value}`)
  return ability
}
