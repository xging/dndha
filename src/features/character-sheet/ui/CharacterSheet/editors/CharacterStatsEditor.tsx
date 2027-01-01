import type { ReactNode } from 'react'
import { getClass, SKILLS, type ClassDefinition } from '../../../compendium'
import { createFreeCharacterData, type CharacterRecord, type ItemBonuses, type SkillProficiencyLevel } from '../../../domain/character'
import { hasSavingThrowProficiency, isAbilityAssigned } from '../../../domain/characterProfile'
import { equipmentStats, equipmentBonusSources, freeStatBreakdown } from '../../../domain/equipmentStats'
import { resolveCampaignRules, type ResolvedCampaignRules } from '../../../domain/campaignRules'
import { useI18n } from '../../../i18n/useI18n'
import { ABILITY_LABELS, formatSigned } from '../../CharacterCreator/creatorModel'
import { FreeNumberField } from './FreeNumberField'
import { FreeField } from './FreeField'
import { AbilityAssignmentTools } from './AbilityAssignmentTools'
import { pactMagicSlots, updatePactMagic } from '../../../domain/compactProgression'
import { abilityModifier, freeAbilityModifier } from '../../../rules/engine'
import type { SheetEditorSelection } from './SheetEditorSelection'
import { SheetEditorFrame } from './SheetEditorFrame'

const COMBAT_FIELDS = {
  armorClassOverride: { label: 'Armor Class', itemKey: 'ac' },
  speedOverride: { label: 'Speed', itemKey: 'speed' },
} as const

const SPELL_FIELDS = {
  spellAttack: { label: 'Spell Attack Bonus' },
  spellSaveDc: { label: 'Spell Save DC' },
} as const

type Props = {
  extraControls?: ReactNode
  selection: SheetEditorSelection
  character: CharacterRecord
  characterClass?: ClassDefinition
  campaignRules?: ResolvedCampaignRules | null
  spellSlots: number[]
  flushSave: () => Promise<boolean>
  saveError: string | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export const CharacterStatsEditor = ({
  extraControls,
  selection,
  character,
  characterClass,
  campaignRules,
  spellSlots,
  flushSave,
  saveError,
  updateCharacter,
  onClose,
}: Props) => {
  const { locale } = useI18n()
  const isFree = character.ruleset === 'free'
  const data = character.free ?? createFreeCharacterData()
  const cls = characterClass ?? getClass(character.classId)
  const pactSlots = pactMagicSlots(character)
  const sources = equipmentBonusSources(character)

  const frame = (
    title: string,
    controls: ReactNode,
    details?: { label: string; value: string }[],
  ) => (
    <SheetEditorFrame
      title={title}
      details={details}
      extraControls={extraControls}
      saveError={saveError}
      save={flushSave}
      onClose={onClose}
    >
      {controls}
    </SheetEditorFrame>
  )

  const numberField = (
    label: string,
    value: number | null,
    change: (current: CharacterRecord, next: number | null) => CharacterRecord,
    options?: { required?: boolean; min?: number; max?: number },
  ) => (
    <FreeNumberField
      label={label}
      value={value}
      optional={!options?.required}
      min={options?.min}
      max={options?.max}
      onCommit={(next) => updateCharacter((current) => change(current, next))}
    />
  )

  const breakdown = (base: number | null, itemKey: keyof ItemBonuses) => {
    const { items, total, assigned } = freeStatBreakdown(base, sources, itemKey)
    return {
      total,
      assigned,
      details: [
        { label: 'Base', value: base === null ? '—' : String(base) },
        ...items.map(({ name, value }) => ({ label: name, value: formatSigned(value) })),
        { label: 'Total', value: !assigned ? '—' : String(total) },
      ],
    }
  }

  if (selection.kind === 'spellSlots') {
    return frame('Spell Slots', (
      <>
        {pactSlots && (
          <fieldset>
            <legend>{locale === 'ru' ? 'Ячейки Магии договора' : 'Pact Magic slots'}</legend>
            {numberField(locale === 'ru' ? 'Уровень ячеек договора' : 'Pact slot level', pactSlots.level,
              (current, value) => value === null
                ? current
                : updatePactMagic(current, (state) => ({ ...state, slotLevelOverride: value })),
              { required: true, min: 1, max: 9 })}
            {numberField(locale === 'ru' ? 'Количество ячеек договора' : 'Pact slot maximum', pactSlots.capacity,
              (current, value) => value === null
                ? current
                : updatePactMagic(current, (state) => ({ ...state, capacityOverride: value })),
              { required: true, min: 0 })}
            {(character.pactMagic?.slotLevelOverride !== undefined || character.pactMagic?.capacityOverride !== undefined) && (
              <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) =>
                updatePactMagic(current, (state) => ({ spent: state.spent })))}>
                {locale === 'ru' ? 'Использовать расчётные ячейки договора' : 'Use calculated Pact Magic slots'}
              </button>
            )}
          </fieldset>
        )}
        {pactSlots && <h3>{locale === 'ru' ? 'Другие ячейки заклинаний' : 'Other spell slots'}</h3>}
        {Array.from({ length: 9 }, (_, index) => (
          <div key={index}>
            {numberField(`Level ${index + 1} Slots`, spellSlots[index] ?? null, (current, value) => {
              const normalized = pactMagicSlots(current) ? updatePactMagic(current, (state) => state) : current
              const capacity = Array.from({ length: 9 }, (_, slot) =>
                (normalized.spellSlotCapacity ?? spellSlots)[slot] ?? 0)
              const overrides = { ...normalized.spellSlotOverrides }
              capacity[index] = value ?? 0
              const spent = Math.min(capacity[index], overrides[String(index)] ?? 0)
              return {
                ...normalized,
                spellSlotCapacity: capacity,
                spellSlotOverrides: { ...overrides, [String(index)]: spent },
              }
            }, { min: 0 })}
          </div>
        ))}
      </>
    ))
  }

  if (selection.kind === 'ability' || selection.kind === 'savingThrow') {
    const { ability, kind } = selection
    const label = ABILITY_LABELS[ability]
    const map = kind === 'ability' ? 'abilityModifiers' : 'savingThrows'
    const base = data[map][ability] ?? null
    const title = kind === 'ability' ? label : `${label} Saving Throw`
    const assigned = isAbilityAssigned(character, ability)
    const proficient = hasSavingThrowProficiency(character, ability, cls?.savingThrows)
    const stat = kind === 'ability'
      ? breakdown(assigned ? character.abilities[ability] : null, ability)
      : breakdown(base, 'savingThrows')
    const modifier = kind === 'ability'
      ? isFree
        ? freeAbilityModifier(assigned ? stat.total : null, data.abilityModifiers[ability])
        : assigned ? abilityModifier(equipmentStats(character).abilities[ability]) : undefined
      : undefined

    return frame(title, (
      <>
        {kind === 'ability' && numberField(`Base ${label}`, assigned ? character.abilities[ability] : null,
          (current, value) => {
            if (value === null) return current
            return {
              ...current,
              abilities: { ...current.abilities, [ability]: value },
              ...(current.setup && { setup: {
                ...current.setup,
                unassignedAbilities: current.setup.unassignedAbilities.filter((id) => id !== ability),
              } }),
            }
          }, { required: true, min: isFree ? undefined : 1, max: isFree ? undefined : 30 })}
        {!isFree && kind === 'ability' && assigned && numberField(
          locale === 'ru' ? `${label}: своё значение` : `${label} Override`,
          character.abilityOverrides[ability] ?? null,
          (current, value) => {
            const overrides = { ...current.abilityOverrides }
            if (value === null) delete overrides[ability]
            else overrides[ability] = value
            return { ...current, abilityOverrides: overrides }
          },
          { min: 1, max: 30 },
        )}
        {isFree && numberField(kind === 'ability' ? `${label} Modifier` : `Base ${title}`,
          kind === 'ability' ? modifier ?? null : base,
          (current, value) => {
            const free = current.free ?? createFreeCharacterData()
            const values = { ...free[map] }
            if (value === null) delete values[ability]
            else values[ability] = value
            return { ...current, free: { ...free, [map]: values } }
          })}
        {isFree && kind === 'ability' && (
          <small>{data.abilityModifiers[ability] !== undefined
            ? locale === 'ru'
              ? 'Задано вручную. Очистите поле для автоматического расчёта.'
              : 'Set manually. Clear the field to use the calculated modifier.'
            : locale === 'ru'
              ? 'Рассчитывается по итоговой характеристике от 1 до 30. Значение можно изменить вручную.'
              : 'Calculated from the total score from 1 to 30. You can enter a manual value.'}</small>
        )}
        {!isFree && kind === 'savingThrow' && (
          <label className="free-actions">
            <input type="checkbox" checked={proficient} onChange={(event) => {
              const checked = event.target.checked
              updateCharacter((current) => {
                const previous = current.savingThrowProficiencies ?? (current.setup ? [] : cls?.savingThrows ?? [])
                return {
                  ...current,
                  savingThrowProficiencies: checked
                    ? [...previous, ability]
                    : previous.filter((id) => id !== ability),
                }
              })
            }} />
            Proficient
          </label>
        )}
        {!isFree && kind === 'ability' && (
          <AbilityAssignmentTools rules={campaignRules ?? resolveCampaignRules(null)} onApply={updateCharacter} />
        )}
      </>
    ), [
      ...(isFree ? stat.details : kind === 'ability' ? [
        ...stat.details.slice(0, -1),
        ...(character.abilityOverrides[ability] !== undefined
          ? [{ label: 'Override', value: String(character.abilityOverrides[ability]) }]
          : []),
        { label: 'Total', value: assigned ? String(equipmentStats(character).abilities[ability]) : '—' },
      ] : []),
      ...(!isFree && kind === 'ability' ? [{
        label: locale === 'ru' ? 'Модификатор' : 'Modifier',
        value: modifier === undefined ? '—' : formatSigned(modifier),
      }] : []),
      ...(kind === 'ability' ? [{
        label: 'Linked skills',
        value: SKILLS.filter((skill) => skill.ability === ability).map((skill) => skill.name).join(', ') || 'None',
      }] : []),
    ])
  }

  if (selection.kind === 'skill') {
    const { id } = selection
    const skill = SKILLS.find((entry) => entry.id === id)
    const label = skill?.name ?? id
    const base = data.skillBonuses[id] ?? null
    const record = character.skills.find((entry) => entry.skillId === id)
    const proficiency = record?.proficiency ?? 'none'
    const setSkill = (customBonus: number | null, nextProficiency: SkillProficiencyLevel) =>
      updateCharacter((current) => ({
        ...current,
        skills: [...current.skills.filter((entry) => entry.skillId !== id), {
          skillId: id,
          proficiency: nextProficiency,
          customBonus: customBonus ?? 0,
        }],
      }))

    return frame(label, isFree ? numberField(`${label} Bonus`, base, (current, value) => {
      const free = current.free ?? createFreeCharacterData()
      const skillBonuses = { ...free.skillBonuses }
      if (value === null) delete skillBonuses[id]
      else skillBonuses[id] = value
      return { ...current, free: { ...free, skillBonuses } }
    }) : (
      <>
        <FreeField label="Proficiency">
          <select value={proficiency} onChange={(event) =>
            setSkill(record?.customBonus ?? null, event.target.value as SkillProficiencyLevel)}>
            <option value="none">None</option>
            <option value="proficient">Proficient</option>
            <option value="expertise">Expertise</option>
          </select>
        </FreeField>
        <FreeNumberField key={id} label={`${label} Bonus`} value={record?.customBonus ?? null} optional
          onCommit={(value) => setSkill(value, proficiency)} />
        {character.setup && (record
          ? <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) => ({
            ...current, skills: current.skills.filter((entry) => entry.skillId !== id),
          }))}>Remove Skill</button>
          : <button type="button" className="sheet-btn" onClick={() => setSkill(0, 'none')}>Add Skill</button>)}
      </>
    ))
  }

  if (selection.kind === 'combat' || selection.kind === 'spellStat') {
    const field = selection.kind === 'combat' ? COMBAT_FIELDS[selection.field] : SPELL_FIELDS[selection.field]
    const override = selection.kind === 'spellStat' && selection.field === 'spellAttack'
      ? 'spellAttackOverride'
      : 'spellSaveDcOverride'
    const base = selection.kind === 'combat'
      ? character[selection.field]
      : isFree ? data[selection.field] : character[override] ?? null
    const stat = breakdown(base, selection.kind === 'combat' ? COMBAT_FIELDS[selection.field].itemKey : selection.field)

    return frame(field.label, numberField(`Base ${field.label}`, base, (current, value) =>
      selection.kind === 'combat'
        ? { ...current, [selection.field]: value }
        : isFree
          ? { ...current, free: { ...(current.free ?? createFreeCharacterData()), [selection.field]: value } }
          : { ...current, [override]: value },
    ), stat.details)
  }

  return null
}
