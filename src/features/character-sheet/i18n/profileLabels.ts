import { compactClasses, compactSpecies, compactSubclasses } from '../compendium/compactLibrary'
import type { CharacterRecord } from '../domain/character'
import { profileLabel } from '../domain/characterProfile'
import type { Locale } from './messages'

const englishSubclasses: Readonly<Record<string, string>> = {
  'subclass.barbarian.1': 'Berserker', 'subclass.barbarian.2': 'Wild Heart',
  'subclass.barbarian.3': 'World Tree', 'subclass.barbarian.4': 'Zealot',
  'subclass.bard.1': 'Valor', 'subclass.bard.2': 'Lore',
  'subclass.bard.3': 'Glamour', 'subclass.bard.4': 'Dance',
  'subclass.cleric.1': 'War', 'subclass.cleric.2': 'Life',
  'subclass.cleric.3': 'Trickery', 'subclass.cleric.4': 'Light',
  'subclass.druid.1': 'Stars', 'subclass.druid.2': 'Land',
  'subclass.druid.3': 'Moon', 'subclass.druid.4': 'Sea',
  'subclass.fighter.1': 'Battle Master', 'subclass.fighter.2': 'Eldritch Knight',
  'subclass.fighter.3': 'Psi Warrior', 'subclass.fighter.4': 'Champion',
  'subclass.monk.1': 'Mercy', 'subclass.monk.2': 'Open Hand',
  'subclass.monk.3': 'Elements', 'subclass.monk.4': 'Shadow',
  'subclass.paladin.1': 'Vengeance', 'subclass.paladin.2': 'Ancients',
  'subclass.paladin.3': 'Devotion', 'subclass.paladin.4': 'Glory',
  'subclass.ranger.1': 'Hunter', 'subclass.ranger.2': 'Beast Master',
  'subclass.ranger.3': 'Fey Wanderer', 'subclass.ranger.4': 'Gloom Stalker',
  'subclass.rogue.1': 'Thief', 'subclass.rogue.2': 'Soulknife',
  'subclass.rogue.3': 'Arcane Trickster', 'subclass.rogue.4': 'Assassin',
  'subclass.sorcerer.1': 'Aberrant Sorcery', 'subclass.sorcerer.2': 'Draconic Sorcery',
  'subclass.sorcerer.3': 'Clockwork Sorcery', 'subclass.sorcerer.4': 'Wild Magic',
  'subclass.warlock.1': 'Archfey', 'subclass.warlock.2': 'Great Old One',
  'subclass.warlock.3': 'Fiend', 'subclass.warlock.4': 'Celestial',
  'subclass.wizard.1': 'Evoker', 'subclass.wizard.2': 'Illusionist',
  'subclass.wizard.3': 'Abjurer', 'subclass.wizard.4': 'Diviner',
}

export const localizedProfileLabel = (
  character: CharacterRecord,
  field: 'speciesId' | 'classId' | 'subclassId',
  locale: Locale,
): string => {
  const custom = character.free?.customProfile?.[field]
  if (custom) return custom
  const id = character[field] ?? ''
  if (field === 'speciesId') {
    const species = compactSpecies.find((item) => item.id === id)
    if (species) return species.name[locale]
  } else if (field === 'classId') {
    const cls = compactClasses.find((item) => item.id === id)
    if (cls) return cls.name[locale]
  } else {
    const subclass = compactSubclasses.find((item) => item.id === id)
    if (subclass) return locale === 'ru' ? subclass.name.ru : englishSubclasses[id] ?? subclass.name.ru
  }
  return profileLabel(character, field)
}
