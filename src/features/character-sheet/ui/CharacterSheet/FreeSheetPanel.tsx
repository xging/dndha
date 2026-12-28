import type { ReactNode } from 'react'
import { getClass, SKILLS, type ClassDefinition } from '../../compendium'
import { createFreeCharacterData, type AbilityId, type CharacterRecord, type ItemBonuses } from '../../domain/character'
import { equipmentBonusSources, freeStatBonuses } from '../../domain/equipmentStats'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import { FreeCharacterEntries } from './FreeCharacterEntries'
import { FreeNumberField } from './FreeNumberField'
import { FreeRollButton } from './FreeRollButton'

const COMBAT_FIELDS = {
  armorClassOverride: { label: 'Armor Class', itemKey: 'ac' },
  initiativeBonusOverride: { label: 'Initiative', itemKey: 'initiative', roll: true },
  speedOverride: { label: 'Speed', itemKey: 'speed' },
} as const

const SPELL_FIELDS = {
  spellAttack: { label: 'Spell Attack Bonus', roll: true },
  spellSaveDc: { label: 'Spell Save DC' },
} as const

export type FreeSheetSelection =
  | { kind: 'ability' | 'savingThrow'; ability: AbilityId }
  | { kind: 'skill'; id: string }
  | { kind: 'combat'; field: keyof typeof COMBAT_FIELDS }
  | { kind: 'spellStat'; field: keyof typeof SPELL_FIELDS }
  | { kind: 'hp' | 'progress' | 'abilities' | 'spells' | 'resources' }

type Props = {
  selection: FreeSheetSelection
  character: CharacterRecord
  characterClass?: ClassDefinition
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export function FreeSheetPanel({ selection, character, characterClass, updateCharacter, onClose }: Props) {
  const data = character.free ?? createFreeCharacterData()
  const sources = equipmentBonusSources(character)
  const closeable = (title: string, controls: ReactNode, details?: InfoPanelContent['details']) =>
    <InfoPanel content={{ title, description: '', details }} onClose={onClose}>{controls}</InfoPanel>

  const field = (label: string, value: number | null, change: (current: CharacterRecord, value: number | null) => CharacterRecord,
    options?: { required?: boolean; min?: number; max?: number },
  ) => (
    <FreeNumberField label={label} value={value} optional={!options?.required} min={options?.min} max={options?.max}
      onCommit={(next) => updateCharacter((current) => change(current, next))} />
  )

  const breakdown = (base: number | null, itemKey: keyof ItemBonuses) => {
    const items = freeStatBonuses(sources, itemKey)
    const total = (base ?? 0) + items.reduce((sum, item) => sum + item.value, 0)
    return {
      total,
      details: [
        { label: 'Base', value: base === null ? '—' : String(base) },
        ...items.map(({ name, value }) => ({ label: name, value: formatSigned(value) })),
        { label: 'Total', value: base === null && items.length === 0 ? '—' : String(total) },
      ],
    }
  }

  if (selection.kind === 'ability' || selection.kind === 'savingThrow') {
    const { ability, kind } = selection
    const label = ABILITY_LABELS[ability]
    const map = kind === 'ability' ? 'abilityModifiers' : 'savingThrows'
    const base = data[map][ability] ?? null
    const title = kind === 'ability' ? label : `${label} Saving Throw`
    const stat = kind === 'ability'
      ? breakdown(character.abilities[ability], ability)
      : breakdown(base, 'savingThrows')
    return closeable(title, <>
      {kind === 'ability' && field(`Base ${label}`, character.abilities[ability], (current, value) =>
        value === null ? current : { ...current, abilities: { ...current.abilities, [ability]: value } }, { required: true })}
      {field(kind === 'ability' ? `${label} Modifier` : `Base ${title}`, base, (current, value) => {
        const free = current.free ?? createFreeCharacterData()
        const values = { ...free[map] }
        if (value === null) delete values[ability]
        else values[ability] = value
        return { ...current, free: { ...free, [map]: values } }
      })}
      <FreeRollButton label={kind === 'ability' ? `${label} Check` : title} bonus={kind === 'ability' ? base ?? 0 : stat.total} />
    </>, stat.details)
  }

  if (selection.kind === 'skill') {
    const { id } = selection
    const label = SKILLS.find((skill) => skill.id === id)?.name ?? id
    const base = data.skillBonuses[id] ?? null
    return closeable(label, <>
      {field(`${label} Bonus`, base, (current, value) => {
        const free = current.free ?? createFreeCharacterData()
        const skillBonuses = { ...free.skillBonuses }
        if (value === null) delete skillBonuses[id]
        else skillBonuses[id] = value
        return { ...current, free: { ...free, skillBonuses } }
      })}
      <FreeRollButton label={label} bonus={base ?? 0} />
    </>)
  }

  if (selection.kind === 'combat' || selection.kind === 'spellStat') {
    const skill = selection.kind === 'combat' ? COMBAT_FIELDS[selection.field] : SPELL_FIELDS[selection.field]
    const base = selection.kind === 'combat' ? character[selection.field] : data[selection.field]
    const stat = breakdown(base, selection.kind === 'combat' ? COMBAT_FIELDS[selection.field].itemKey : selection.field)
    return closeable(skill.label, <>
      {field(`Base ${skill.label}`, base, (current, value) => selection.kind === 'combat'
        ? { ...current, [selection.field]: value }
        : { ...current, free: { ...(current.free ?? createFreeCharacterData()), [selection.field]: value } },
      )}
      {'roll' in skill && <FreeRollButton label={skill.label} bonus={stat.total} />}
    </>, stat.details)
  }

  if (selection.kind === 'hp') {
    return closeable('Hit Points', <>
      {field('Current HP', character.currentHp, (current, value) =>
        value === null ? current : { ...current, currentHp: Math.min(current.maxHp, value) },
      { required: true, min: 0, max: character.maxHp })}
      {field('Maximum HP', character.maxHp, (current, value) =>
        value === null ? current : { ...current, maxHp: value, currentHp: Math.min(current.currentHp, value) }, { required: true, min: 0 })}
    </>)
  }

  if (selection.kind === 'progress') {
    return closeable('Level & Experience', <>
      {field('Level', character.level, (current, value) =>
        value === null ? current : { ...current, level: value }, { required: true, min: 1 })}
      {field('Experience', character.experience, (current, value) =>
        value === null ? current : { ...current, experience: value }, { required: true, min: 0 })}
    </>)
  }

  const title = selection.kind === 'abilities' ? 'Manage Abilities' :
    selection.kind === 'spells' ? 'Manage Spells' : 'Manage Resources'
  return closeable(title,
    <FreeCharacterEntries
      character={character}
      characterClass={characterClass ?? getClass(character.classId)}
      data={data}
      section={selection.kind}
      updateCharacter={updateCharacter}
      updateData={(change) => updateCharacter((current) => ({
        ...current, free: change(current.free ?? createFreeCharacterData()),
      }))}
    />,
  )
}
