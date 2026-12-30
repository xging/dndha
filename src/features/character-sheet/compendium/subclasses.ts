import { compactSubclasses } from './compactLibrary'

export type SubclassDefinition = {
  id: string
  classId: string
  name: string
  description: string
  selectionLevel: number
}

export const SUBCLASSES: readonly SubclassDefinition[] = compactSubclasses.map((subclass) => ({
  id: subclass.id, classId: subclass.classId, name: subclass.name.ru,
  description: '', selectionLevel: subclass.selectionLevel,
}))

export const getSubclass = (id: string): SubclassDefinition | undefined => {
  return SUBCLASSES.find((subclass) => subclass.id === id)
}

export const getSubclassesForClass = (classId: string): SubclassDefinition[] => {
  return SUBCLASSES.filter((subclass) => subclass.classId === classId)
}
