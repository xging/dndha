import type { AbilityId, CharacterRecord } from '../../../domain/character'
import { isAbilityAssigned } from '../../../domain/characterProfile'

export const AbilityScore = ({ character, ability, score, className }: {
  character: CharacterRecord
  ability: AbilityId
  score: number
  className: string
}) => {
  if (!isAbilityAssigned(character, ability)) return <span className={className}>—</span>
  const base = character.ruleset === 'free' ? character.abilities[ability]
    : character.abilityOverrides[ability] ?? character.abilities[ability]
  const gain = score - base
  if (gain <= 0) return <span className={className}>{score}</span>
  return <span className={className + ' is-equipment-boosted'}>{score}{' '}
    <small title="Equipment bonus" aria-label={'Equipment bonus +' + gain}>(+{gain})</small>
  </span>
}
