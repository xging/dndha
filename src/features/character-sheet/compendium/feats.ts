import { compactFeats } from './compactLibrary'

export type FeatDefinition = {
  id: string
  name: string
  category: string
  description: string
}

export const FEATS: readonly FeatDefinition[] = compactFeats.map((feat) => ({
  id: feat.id, name: feat.name.ru, category: feat.category, description: '',
}))

export const getFeat = (id: string): FeatDefinition | undefined => {
  return FEATS.find((feat) => feat.id === id)
}
