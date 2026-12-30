import { compactBackgrounds } from './compactLibrary'
import { getSkill } from './skills'

export type BackgroundDefinition = {
  id: string
  name: string
  description: string
  abilityScoreOptions: string
  skillIds: [string, string]
  originFeatId: string
  toolProficiency?: string
  equipmentSummary: string
}

export const BACKGROUNDS: readonly BackgroundDefinition[] = compactBackgrounds.map((background) => {
  const skillIds = background.skillProficiencies.map((name) => {
    const skill = getSkill(`skill.${name}`)
    if (!skill) throw new Error(`Unknown skill ${name} in ${background.id}`)
    return skill.id
  })
  if (skillIds.length !== 2) throw new Error(`Expected two skills for ${background.id}`)
  return {
    id: background.id, name: background.name.ru, description: '',
    abilityScoreOptions: background.abilityScoreOptions.join(', '),
    skillIds: [skillIds[0], skillIds[1]], originFeatId: background.originFeatId,
    toolProficiency: background.toolProficiencies.join(', '), equipmentSummary: '',
  }
})

export const getBackground = (id: string): BackgroundDefinition | undefined => {
  return BACKGROUNDS.find((background) => background.id === id)
}
