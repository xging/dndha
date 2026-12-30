import { compactSpecies } from './compactLibrary'

export type SpeciesTrait = { id?: string; name: string; description: string }
export type SpeciesDefinition = {
  id: string
  name: string
  size: 'Small' | 'Medium' | 'Large' | 'Small or Medium'
  speed: number
  languages: string[]
  traits: SpeciesTrait[]
}

export const SPECIES: readonly SpeciesDefinition[] = compactSpecies.map((species) => ({
  id: species.id,
  name: species.name.ru,
  size: species.size === 'small' ? 'Small' : species.size === 'medium' ? 'Medium' : 'Small or Medium',
  speed: species.speedFt,
  languages: [],
  traits: species.traits.map((trait) => ({ id: trait.id, name: trait.name, description: '' })),
}))

export const getSpecies = (id: string): SpeciesDefinition | undefined => {
  return SPECIES.find((species) => species.id === id)
}
