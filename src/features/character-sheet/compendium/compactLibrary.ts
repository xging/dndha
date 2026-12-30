import backgrounds from './dnd2024/backgrounds.json'
import classes from './dnd2024/classes.json'
import feats from './dnd2024/feats.json'
import features from './dnd2024/features.json'
import indexes from './dnd2024/indexes.json'
import manifest from './dnd2024/manifest.json'
import progression from './dnd2024/progression.json'
import resources from './dnd2024/resources.json'
import rules from './dnd2024/rules.json'
import skills from './dnd2024/skills.json'
import species from './dnd2024/species.json'
import spellLists from './dnd2024/spell_lists.json'
import spells from './dnd2024/spells.json'
import subclasses from './dnd2024/subclasses.json'

type Location = { file: string; pointer: string }
type Entity = { id: string }
type Class = (typeof classes)[number]
type Subclass = (typeof subclasses)[number]
type Feature = (typeof features)[number] | Subclass['progression'][number]['features'][number]
type Spell = (typeof spells)[number]
type Feat = (typeof feats)[number]
type Species = (typeof species)[number]
type Background = (typeof backgrounds)[number]
type Skill = (typeof skills)[number]
type Progression = (typeof progression)[keyof typeof progression]
type SpellList = (typeof spellLists)[keyof typeof spellLists]
type Resource = (typeof resources.RESOURCE_REGISTRY.resources)[number]

const documents: Record<string, unknown> = {
  'backgrounds.json': backgrounds,
  'classes.json': classes,
  'feats.json': feats,
  'features.json': features,
  'indexes.json': indexes,
  'manifest.json': manifest,
  'progression.json': progression,
  'resources.json': resources,
  'rules.json': rules,
  'skills.json': skills,
  'species.json': species,
  'spell_lists.json': spellLists,
  'spells.json': spells,
  'subclasses.json': subclasses,
}

const isEntity = (value: unknown): value is Entity => {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
}

const atLocation = ({ file, pointer }: Location): unknown => {
  if (!Object.hasOwn(documents, file) || (pointer !== '' && !pointer.startsWith('/'))) {
    throw new Error(`Invalid compact library location: ${file}#${pointer}`)
  }
  let value = documents[file]
  for (const token of pointer === '' ? [] : pointer.slice(1).split('/')) {
    if (/~(?![01])/.test(token)) throw new Error(`Invalid JSON pointer: ${file}#${pointer}`)
    const key = token.replace(/~1/g, '/').replace(/~0/g, '~')
    if (typeof value !== 'object' || value === null || !Object.hasOwn(value, key)) {
      throw new Error(`Unresolved compact library location: ${file}#${pointer}`)
    }
    value = (value as Record<string, unknown>)[key]
  }
  return value
}

const buildEntityIndex = (): Map<string, Entity> => {
  if (manifest.sourceRelease !== '1.0.0' || manifest.handoffRelease !== '1.3.7' || manifest.format !== 'compact-1') {
    throw new Error('Unsupported D&D compact library version or format')
  }
  const expectedFiles = Object.keys(documents)
  if (new Set(manifest.files).size !== manifest.files.length ||
      expectedFiles.some((file) => !manifest.files.includes(file))) {
    throw new Error('D&D compact library manifest does not match the loaded files')
  }
  const collections = { classes, subclasses, features, spells, feats, species, backgrounds, skills }
  for (const [name, values] of Object.entries(collections)) {
    const count = manifest.counts[name as keyof typeof manifest.counts]
    if (values.length !== count) throw new Error(`D&D compact library count mismatch: ${name}`)
  }

  const result = new Map<string, Entity>()
  const add = (value: unknown) => {
    if (!isEntity(value)) return
    const existing = result.get(value.id)
    if (existing && existing !== value) throw new Error(`Duplicate compact library ID: ${value.id}`)
    result.set(value.id, value)
  }

  for (const [id, location] of Object.entries(indexes.entities)) {
    const value = atLocation(location)
    if (!isEntity(value) || value.id !== id) throw new Error(`Invalid compact library entity index: ${id}`)
    add(value)
  }
  for (const [name, values] of Object.entries(collections)) {
    if (name === 'skills') continue
    for (const value of values) {
      if (result.get(value.id) !== value) throw new Error(`Missing compact library index: ${value.id}`)
    }
  }
  for (const location of Object.values(indexes.sourcePaths)) add(atLocation(location))
  for (const skill of skills) add(skill)
  for (const subclass of subclasses) {
    for (const level of subclass.progression) for (const feature of level.features) add(feature)
  }
  for (const resource of resources.RESOURCE_REGISTRY.resources) add(resource)
  return result
}

const entityIndex = buildEntityIndex()
export const compactClasses: readonly Class[] = classes
export const compactSubclasses: readonly Subclass[] = subclasses
export const compactFeatures: readonly (typeof features)[number][] = features
export const compactSpells: readonly Spell[] = spells
export const compactFeats: readonly Feat[] = feats
export const compactSpecies: readonly Species[] = species
export const compactBackgrounds: readonly Background[] = backgrounds
export const compactSkills: readonly Skill[] = skills
export const compactSpellcastingRules = rules.spellcasting
const subclassFeatureIds = new Set(
  subclasses.flatMap((subclass) => subclass.progression.flatMap((level) =>
    level.features.map((feature) => feature.id))),
)
const subclassFeatureOwners = new Map(
  subclasses.flatMap((subclass) => subclass.progression.flatMap((level) =>
    level.features.map((feature) => [feature.id, subclass.id] as const))),
)

export const resolveEntity = (id: string): Entity | undefined => {
  return entityIndex.get(id)
}

const indexed = <T extends Entity>(id: string, file: string): T | undefined => {
  const location = (indexes.entities as Record<string, Location>)[id]
  if (!location || location.file !== file) return undefined
  return resolveEntity(id) as T | undefined
}

export const getClass = (id: string) => { return indexed<Class>(id, 'classes.json') }
export const getSubclass = (id: string) => { return indexed<Subclass>(id, 'subclasses.json') }
export const getSpell = (id: string) => { return indexed<Spell>(id, 'spells.json') }
export const getFeat = (id: string) => { return indexed<Feat>(id, 'feats.json') }
export const getSpecies = (id: string) => { return indexed<Species>(id, 'species.json') }
export const getBackground = (id: string) => { return indexed<Background>(id, 'backgrounds.json') }
export const getSkill = (id: string): Skill | undefined => {
  return skills.find((skill) => skill.id === id)
}

export const getFeature = (id: string): Feature | undefined => {
  const feature = indexed<Feature>(id, 'features.json')
  if (feature) return feature
  return subclassFeatureIds.has(id) ? resolveEntity(id) as Feature : undefined
}

export const getFeatureSubclassId = (id: string): string | undefined => {
  return subclassFeatureOwners.get(id)
}

export const getClassProgression = (classId: string): Progression | undefined => {
  const cls = getClass(classId)
  return cls ? resolveEntity(cls.progressionRef) as Progression | undefined : undefined
}

export const getSpellList = (classId: string): SpellList | undefined => {
  const cls = getClass(classId)
  return cls?.spellListRef ? resolveEntity(cls.spellListRef) as SpellList | undefined : undefined
}

export const getResourceRules = (resourceId: string): Resource | undefined => {
  return resources.RESOURCE_REGISTRY.resources.find((resource) => resource.id === resourceId)
}

export const getClassResources = (classId: string, subclassId?: string | null, level = 1): Resource[] => {
  return resources.RESOURCE_REGISTRY.resources.filter((resource) =>
    resource.kind !== 'spell_slots' &&
    (!('restBinding' in resource) || !resource.restBinding || resource.restBinding.minimumLevel <= level) &&
    (!('referenceBinding' in resource) || !resource.referenceBinding || resource.referenceBinding.minimumLevel <= level) &&
    (('ownerClassId' in resource && resource.ownerClassId === classId) ||
      (Boolean(subclassId) && 'ownerSubclassId' in resource && resource.ownerSubclassId === subclassId)))
}

export const getClassResourceReferenceMaximum = (
  classId: string, subclassId: string | null | undefined, level: number, resourceId: string,
): number | undefined => {
  const resource = getClassResources(classId, subclassId, level).find((entry) => entry.id === resourceId)
  if (!resource || !('restBinding' in resource) || !resource.restBinding ||
      typeof resource.restBinding.maximumField !== 'string') return undefined
  const row = getClassProgression(classId)?.levels.find((entry) => entry.level === level)
  if (!row || !('classResources' in row)) return undefined
  const values: Record<string, unknown> = row.classResources
  const maximum = values[resource.restBinding.maximumField]
  return typeof maximum === 'number' && Number.isSafeInteger(maximum) && maximum >= 0 ? maximum : undefined
}
