import { useRef, useState, type ReactNode } from 'react'
import { getClass, SKILLS, type ClassDefinition } from '../../compendium'
import { createFreeCharacterData, type AbilityId, type CharacterRecord, type ItemBonuses, type SkillProficiencyLevel } from '../../domain/character'
import { characterResources, hasConfiguredHp, hasSavingThrowProficiency, isAbilityAssigned } from '../../domain/characterProfile'
import { equipmentBonusSources, equipmentStats, freeStatBreakdown } from '../../domain/equipmentStats'
import { resolveCampaignRules, type ResolvedCampaignRules } from '../../domain/campaignRules'
import { CharacterProfileForm } from '../CharacterCreator/CharacterCreator'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import { FreeCharacterEntries } from './FreeCharacterEntries'
import { FreeNumberField } from './FreeNumberField'
import { AbilityAssignmentTools } from './AbilityAssignmentTools'

const COMBAT_FIELDS = {
  armorClassOverride: { label: 'Armor Class', itemKey: 'ac' },
  speedOverride: { label: 'Speed', itemKey: 'speed' },
} as const

const SPELL_FIELDS = {
  spellAttack: { label: 'Spell Attack Bonus' },
  spellSaveDc: { label: 'Spell Save DC' },
} as const

export type FreeSheetSelection =
  | { kind: 'ability' | 'savingThrow'; ability: AbilityId }
  | { kind: 'skill'; id: string }
  | { kind: 'combat'; field: keyof typeof COMBAT_FIELDS }
  | { kind: 'spellStat'; field: keyof typeof SPELL_FIELDS }
  | { kind: 'effects' | 'hp' | 'progress' | 'abilities' | 'spells' | 'resources' | 'profile' | 'notes' | 'spellSlots' | 'skills' }

type Props = {
  extraControls?: ReactNode
  selection: FreeSheetSelection
  character: CharacterRecord
  characterClass?: ClassDefinition
  campaignRules?: ResolvedCampaignRules | null
  spellSlots?: number[]
  flushSave: () => Promise<boolean>
  saveError: string | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export function FreeSheetPanel({
  extraControls, selection, character, characterClass, campaignRules, spellSlots = [],
  flushSave, saveError, updateCharacter, onClose,
}: Props) {
  const controlsRef = useRef<HTMLDivElement>(null)
  const [submitting, setSubmitting] = useState(false)
  const save = async () => {
    const controls = controlsRef.current
    if (document.activeElement instanceof HTMLElement && controls?.contains(document.activeElement)) document.activeElement.blur()
    const invalid = controls?.querySelector<HTMLInputElement>('input:invalid, [aria-invalid="true"]')
    if (invalid) {
      invalid.focus()
      invalid.reportValidity()
      return
    }
    setSubmitting(true)
    if (await flushSave()) onClose()
    else setSubmitting(false)
  }
  const [effectName, setEffectName] = useState('')
  const [pickedSkill, setPickedSkill] = useState('')
  const isFree = character.ruleset === 'free'
  const data = character.free ?? createFreeCharacterData()
  const cls = characterClass ?? getClass(character.classId)
  const sources = equipmentBonusSources(character)
  const closeable = (title: string, controls: ReactNode, details?: InfoPanelContent['details']) =>
    <InfoPanel content={{ title, description: '', details }} onClose={onClose}>
      <div className="sheet-editor-controls" ref={controlsRef}>{controls}{extraControls}</div>
      {selection.kind !== 'profile' && <footer className="sheet-editor-footer">
        {saveError && <span role="alert">{saveError}</span>}
        <button type="button" className="sheet-btn" disabled={submitting} onClick={() => void save()}>
          {submitting ? 'Saving…' : 'Save'}
        </button>
      </footer>}
    </InfoPanel>

  const field = (label: string, value: number | null, change: (current: CharacterRecord, value: number | null) => CharacterRecord,
    options?: { required?: boolean; min?: number; max?: number },
  ) => (
    <FreeNumberField label={label} value={value} optional={!options?.required} min={options?.min} max={options?.max}
      onCommit={(next) => updateCharacter((current) => change(current, next))} />
  )

  const breakdown = (base: number | null, itemKey: keyof ItemBonuses) => {
    const { items, total, assigned } = freeStatBreakdown(base, sources, itemKey)
    return {
      total,
      details: [
        { label: 'Base', value: base === null ? '—' : String(base) },
        ...items.map(({ name, value }) => ({ label: name, value: formatSigned(value) })),
        { label: 'Total', value: !assigned ? '—' : String(total) },
      ],
    }
  }

  if (selection.kind === 'profile') {
    return closeable('Basic Information', <div className="sheet-profile-form">
      <CharacterProfileForm existing={character} campaignRules={campaignRules}
        onSave={async (record) => {
          updateCharacter(() => record)
          if (await flushSave()) onClose()
          else throw new Error('Could not save character. Try again.')
        }} onCancel={onClose} />
    </div>)
  }

  if (selection.kind === 'notes') {
    return closeable('Character Details', <>
      {([
        ['backstory', 'Backstory'], ['personalityTraits', 'Personality Traits'], ['ideals', 'Ideals'],
        ['bonds', 'Bonds'], ['flaws', 'Flaws'], ['appearance', 'Appearance'], ['additionalNotes', 'Additional Notes'],
      ] as const).map(([key, label]) => (
        <label key={key} className="sheet-detail-field">
          <span>{label}</span>
          <textarea rows={3} value={character.notes[key]} onChange={(event) => {
            const value = event.target.value
            updateCharacter((current) => ({ ...current, notes: { ...current.notes, [key]: value } }))
          }} />
        </label>
      ))}
    </>)
  }

  if (selection.kind === 'spellSlots') {
    return closeable('Spell Slots', <>
      {Array.from({ length: 9 }, (_, index) => (
        <div key={index}>{field(`Level ${index + 1} Slots`, spellSlots[index] ?? null, (current, value) => {
          const capacity = Array.from({ length: 9 }, (_, slot) => spellSlots[slot] ?? 0)
          capacity[index] = value ?? 0
          const spent = Math.min(capacity[index], current.spellSlotOverrides?.[String(index)] ?? 0)
          return {
            ...current, spellSlotCapacity: capacity,
            spellSlotOverrides: { ...current.spellSlotOverrides, [String(index)]: spent },
          }
        }, { min: 0 })}</div>
      ))}
    </>)
  }

  if (selection.kind === 'ability' || selection.kind === 'savingThrow') {
    const { ability, kind } = selection
    const label = ABILITY_LABELS[ability]
    const map = kind === 'ability' ? 'abilityModifiers' : 'savingThrows'
    const base = data[map][ability] ?? null
    const title = kind === 'ability' ? label : `${label} Saving Throw`
    const assigned = isAbilityAssigned(character, ability)
    const dndProficient = hasSavingThrowProficiency(character, ability, cls?.savingThrows)
    const stat = kind === 'ability'
      ? breakdown(assigned ? character.abilities[ability] : null, ability)
      : breakdown(base, 'savingThrows')
    return closeable(title, <>
      {kind === 'ability' && field(`Base ${label}`, assigned ? character.abilities[ability] : null, (current, value) => {
        if (value === null) return current
        const overrides = { ...current.abilityOverrides }
        delete overrides[ability]
        return {
          ...current, abilities: { ...current.abilities, [ability]: value }, abilityOverrides: overrides,
          ...(current.setup && { setup: {
            ...current.setup, unassignedAbilities: current.setup.unassignedAbilities.filter((id) => id !== ability),
          } }),
        }
      }, { required: true, min: isFree ? undefined : 1, max: isFree ? undefined : 30 })}
      {isFree && field(kind === 'ability' ? `${label} Modifier` : `Base ${title}`, base, (current, value) => {
        const free = current.free ?? createFreeCharacterData()
        const values = { ...free[map] }
        if (value === null) delete values[ability]
        else values[ability] = value
        return { ...current, free: { ...free, [map]: values } }
      })}
      {!isFree && kind === 'savingThrow' && <label className="free-actions">
        <input type="checkbox" checked={dndProficient} onChange={(event) => {
          const checked = event.target.checked
          updateCharacter((current) => {
            const previous = current.savingThrowProficiencies ?? (current.setup ? [] : cls?.savingThrows ?? [])
            return { ...current, savingThrowProficiencies: checked ? [...previous, ability] : previous.filter((id) => id !== ability) }
          })
        }} /> Proficient
      </label>}
      {!isFree && kind === 'ability' &&
        <AbilityAssignmentTools rules={campaignRules ?? resolveCampaignRules(null)} onApply={updateCharacter} />}
    </>, [
      ...(isFree ? stat.details : kind === 'ability' ? [
        ...stat.details.slice(0, -1),
        ...(character.abilityOverrides[ability] !== undefined ? [{ label: 'Override', value: String(character.abilityOverrides[ability]) }] : []),
        { label: 'Total', value: assigned ? String(equipmentStats(character).abilities[ability]) : '—' },
      ] : []),
      ...(kind === 'ability' ? [{
        label: 'Linked skills', value: SKILLS.filter((skill) => skill.ability === ability).map((skill) => skill.name).join(', ') || 'None',
      }] : []),
    ])
  }

  const skillPicker = (
    <label className="free-field">
      <span>Choose Skill</span>
      <select value={pickedSkill} onChange={(event) => setPickedSkill(event.target.value)}>
        <option value="">Select a skill</option>
        {SKILLS.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
      </select>
    </label>
  )

  if (selection.kind === 'skills' && !pickedSkill) return closeable('Manage Skills', skillPicker)

  if (selection.kind === 'skill' || selection.kind === 'skills') {
    const id = selection.kind === 'skill' ? selection.id : pickedSkill
    const skill = SKILLS.find((entry) => entry.id === id)
    const label = skill?.name ?? id
    const base = data.skillBonuses[id] ?? null
    const record = character.skills.find((entry) => entry.skillId === id)
    const proficiency = record?.proficiency ?? 'none'
    const setSkill = (customBonus: number | null, nextProficiency: SkillProficiencyLevel) => updateCharacter((current) => ({
      ...current,
      skills: [...current.skills.filter((entry) => entry.skillId !== id), {
        skillId: id, proficiency: nextProficiency, customBonus: customBonus ?? 0,
      }],
    }))
    return closeable(selection.kind === 'skills' ? 'Manage Skills' : label, <>
      {selection.kind === 'skills' && skillPicker}
      {isFree ? field(`${label} Bonus`, base, (current, value) => {
        const free = current.free ?? createFreeCharacterData()
        const skillBonuses = { ...free.skillBonuses }
        if (value === null) delete skillBonuses[id]
        else skillBonuses[id] = value
        return { ...current, free: { ...free, skillBonuses } }
      }) : <>
        <label className="free-field">
          <span>Proficiency</span>
          <select value={proficiency} onChange={(event) => setSkill(record?.customBonus ?? null, event.target.value as SkillProficiencyLevel)}>
            <option value="none">None</option><option value="proficient">Proficient</option><option value="expertise">Expertise</option>
          </select>
        </label>
        <FreeNumberField key={id} label={`${label} Bonus`} value={record?.customBonus ?? null} optional
          onCommit={(value) => setSkill(value, proficiency)} />
        {character.setup && (record ?
          <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) => ({
            ...current, skills: current.skills.filter((entry) => entry.skillId !== id),
          }))}>Remove Skill</button> :
          <button type="button" className="sheet-btn" onClick={() => setSkill(0, 'none')}>Add Skill</button>)}
      </>}
    </>)
  }

  if (selection.kind === 'combat' || selection.kind === 'spellStat') {
    const skill = selection.kind === 'combat' ? COMBAT_FIELDS[selection.field] : SPELL_FIELDS[selection.field]
    const override = selection.kind === 'spellStat' && selection.field === 'spellAttack' ? 'spellAttackOverride' : 'spellSaveDcOverride'
    const base = selection.kind === 'combat' ? character[selection.field] :
      isFree ? data[selection.field] : character[override] ?? null
    const stat = breakdown(base, selection.kind === 'combat' ? COMBAT_FIELDS[selection.field].itemKey : selection.field)
    return closeable(skill.label, <>
      {field(`Base ${skill.label}`, base, (current, value) => selection.kind === 'combat'
        ? { ...current, [selection.field]: value }
        : isFree ? { ...current, free: { ...(current.free ?? createFreeCharacterData()), [selection.field]: value } } :
          { ...current, [override]: value },
      )}
    </>, stat.details)
  }

  if (selection.kind === 'effects') {
    return closeable('Active effects', <>
      <ul>{character.activeEffects?.map(effect => <li key={effect}>{effect}
        <button className="sheet-chip-btn" aria-label={'Remove ' + effect} onClick={() => updateCharacter(current => ({
          ...current, activeEffects: current.activeEffects?.filter(name => name !== effect),
        }))}>×</button></li>)}</ul>
      <form onSubmit={event => {
        event.preventDefault()
        const name = effectName.trim()
        if (!name) return
        updateCharacter(current => ({ ...current, activeEffects: [...new Set([...(current.activeEffects ?? []), name])] }))
        setEffectName('')
      }}>
        <label className="free-field">Condition or effect<input value={effectName} onChange={event => setEffectName(event.target.value)} /></label>
        <button className="sheet-btn" disabled={!effectName.trim()}>Add effect</button>
      </form>
    </>)
  }

  if (selection.kind === 'hp') {
    const ready = hasConfiguredHp(character)
    return closeable('Hit Points', <>
      {field('Maximum HP', ready ? character.maxHp : null, (current, value) =>
        value === null ? current : {
          ...current, maxHp: value, currentHp: ready ? Math.min(current.currentHp, value) : value,
          ...(current.setup && { setup: { ...current.setup, hpUnset: false } }),
        }, { required: true, min: isFree ? 0 : 1 })}
      {ready && field('Current HP', character.currentHp, (current, value) =>
        value === null ? current : { ...current, currentHp: Math.min(current.maxHp, value) },
      { required: true, min: 0, max: character.maxHp })}
      {ready && field('Temporary HP', character.tempHp, (current, value) =>
        value === null ? current : { ...current, tempHp: value }, { required: true, min: 0 })}
    </>)
  }

  if (selection.kind === 'progress') {
    return closeable('Level & Experience', <>
      {!isFree && <fieldset><legend>Level-up rules</legend>
        {([['autoLevelHp', 'Apply HP increases'], ['autoLevelAbilities', 'Apply ability increases']] as const).map(([key, label]) =>
          <label key={key} className="free-check"><input type="checkbox" checked={character[key] !== false}
            onChange={event => {
              const enabled = event.target.checked
              updateCharacter(current => ({ ...current, [key]: enabled }))
            }} />{label}</label>)}
      </fieldset>}
      {field('Level', character.level, (current, value) =>
        value === null ? current : {
          ...current, level: value, hitDiceUsed: Math.min(current.hitDiceUsed, value),
          ...(value < 3 && value !== current.level && { subclassId: null, ...(current.free && {
            free: { ...current.free, customProfile: { ...current.free.customProfile, subclassId: undefined } },
          }) }),
        }, { required: true, min: 1, max: isFree ? undefined : Math.max(campaignRules?.maxLevel ?? 20, character.level) })}
      {field('Experience', character.experience, (current, value) =>
        value === null ? current : { ...current, experience: value }, { required: true, min: 0 })}
    </>)
  }

  const title = selection.kind === 'abilities' ? 'Manage Abilities' :
    selection.kind === 'spells' ? 'Manage Spells' : 'Manage Resources'
  return closeable(title,
    <FreeCharacterEntries
      character={character}
      characterClass={cls}
      species={campaignRules?.species.find((species) => species.id === character.speciesId)}
      section={selection.kind}
      updateCharacter={updateCharacter}
      updateResources={(change) => updateCharacter((current) => current.ruleset === 'free' ? {
        ...current, free: { ...(current.free ?? createFreeCharacterData()), resources: change(characterResources(current)) },
      } : { ...current, resources: change(characterResources(current)) })}
    />,
  )
}
