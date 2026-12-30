import type { AbilityId } from '../domain/character'
import { compactAbility } from './abilities'
import { compactSkills } from './compactLibrary'

export type SkillDefinition = { id: string; name: string; ability: AbilityId }

export const SKILLS: readonly SkillDefinition[] = compactSkills.map((skill) => ({
  id: skill.id,
  name: skill.name.ru,
  ability: compactAbility(skill.ability),
}))

export const getSkill = (id: string): SkillDefinition | undefined => {
  return SKILLS.find((skill) => skill.id === id)
}
