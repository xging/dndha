import { useRef, useState, type ReactNode } from 'react'
import { CLASSES, SPECIES, getClass, SKILLS, type ClassDefinition } from '../../compendium'
import { DND_2024_PRESET, dnd2024CharacterItems, dnd2024SuggestedSpellIds } from '../../compendium/dnd2024Preset'
import { getSpecies } from '../../compendium'
import { createFreeCharacterData, type AbilityId, type CharacterRecord, type ItemBonuses, type SkillProficiencyLevel } from '../../domain/character'
import { characterResources, hasConfiguredHp, hasSavingThrowProficiency, isAbilityAssigned, subclassAvailable } from '../../domain/characterProfile'
import { equipmentBonusSources, equipmentStats, freeStatBreakdown } from '../../domain/equipmentStats'
import { resolveCampaignRules, type ResolvedCampaignRules } from '../../domain/campaignRules'
import { useI18n } from '../../i18n/useI18n'
import { CharacterProfileForm } from '../CharacterCreator/CharacterCreator'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import { GameCatalog } from './GameCatalog'
import { ResourceSection } from './ResourceSection'
import { FreeNumberField } from './FreeNumberField'
import { FreeField } from './FreeField'
import { AbilityAssignmentTools } from './AbilityAssignmentTools'
import { buildCatalog, findCharacterFeature, saveCharacterSpell, saveCustomElement } from '../../domain/characterElements'
import { listLibrary } from '../../services/elementLibrary'
import { ElementForm } from './ElementForm'
import { SpellCasting } from './SpellCasting'
import { SpellDetails } from './SpellDetails'
import { ElementDetails } from './ElementDetails'
import { ElementUsage } from './ElementUsage'
import { pactMagicSlots, updatePactMagic } from '../../domain/compactProgression'
import type { SheetEditorSelection } from './SheetEditorSelection'
import { SpellMechanicsEditor } from './SpellMechanicsEditor'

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
  spellSlots?: number[]
  spellSaveDC?: number | null
  spellAttack?: number | null
  spellAbility?: AbilityId
  flushSave: () => Promise<boolean>
  saveError: string | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
  onNavigate: (selection: SheetEditorSelection) => void
  onAdjustSpellSlot: (levelIndex: number, delta: number) => void
  onAdjustFeatureUses: (featureId: string, delta: number) => void
}

export const FreeSheetPanel = ({
  extraControls, selection, character, characterClass, campaignRules, spellSlots = [], spellSaveDC, spellAttack, spellAbility,
  flushSave, saveError, updateCharacter, onClose, onNavigate, onAdjustSpellSlot, onAdjustFeatureUses,
}: Props) => {
  const { m, locale } = useI18n()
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
  const isFree = character.ruleset === 'free'
  const data = character.free ?? createFreeCharacterData()
  const cls = characterClass ?? getClass(character.classId)
  const pactSlots = pactMagicSlots(character)
  const sources = equipmentBonusSources(character)
  const closeable = (title: string, controls: ReactNode, details?: InfoPanelContent['details'], subtitle?: string) =>
    <InfoPanel content={{ title, description: '', details, subtitle }} onClose={onClose}>
      <div className="sheet-editor-controls" ref={controlsRef}>{controls}{extraControls}</div>
      {selection.kind !== 'profile' && selection.kind !== 'editSpell' && selection.kind !== 'castSpell' &&
        selection.kind !== 'spellDetails' && selection.kind !== 'contentDetails' && selection.kind !== 'editContent' &&
        <footer className="sheet-editor-footer">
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
      total, assigned,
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
      {pactSlots && <fieldset><legend>{locale === 'ru' ? 'Ячейки Магии договора' : 'Pact Magic slots'}</legend>
        {field(locale === 'ru' ? 'Уровень ячеек договора' : 'Pact slot level', pactSlots.level, (current, value) =>
          value === null ? current : updatePactMagic(current, (state) => ({ ...state, slotLevelOverride: value })),
        { required: true, min: 1, max: 9 })}
        {field(locale === 'ru' ? 'Количество ячеек договора' : 'Pact slot maximum', pactSlots.capacity, (current, value) =>
          value === null ? current : updatePactMagic(current, (state) => ({ ...state, capacityOverride: value })),
        { required: true, min: 0 })}
        {(character.pactMagic?.slotLevelOverride !== undefined || character.pactMagic?.capacityOverride !== undefined) &&
          <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) =>
            updatePactMagic(current, (state) => ({ spent: state.spent })))}>
            {locale === 'ru' ? 'Использовать расчётные ячейки договора' : 'Use calculated Pact Magic slots'}
          </button>}
      </fieldset>}
      {pactSlots && <h3>{locale === 'ru' ? 'Другие ячейки заклинаний' : 'Other spell slots'}</h3>}
      {Array.from({ length: 9 }, (_, index) => (
        <div key={index}>{field(`Level ${index + 1} Slots`, spellSlots[index] ?? null, (current, value) => {
          const normalized = pactMagicSlots(current) ? updatePactMagic(current, (state) => state) : current
          const capacity = Array.from({ length: 9 }, (_, slot) => (normalized.spellSlotCapacity ?? spellSlots)[slot] ?? 0)
          const overrides = { ...normalized.spellSlotOverrides }
          capacity[index] = value ?? 0
          const spent = Math.min(capacity[index], overrides[String(index)] ?? 0)
          return {
            ...normalized, spellSlotCapacity: capacity,
            spellSlotOverrides: { ...overrides, [String(index)]: spent },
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
        return {
          ...current, abilities: { ...current.abilities, [ability]: value },
          ...(current.setup && { setup: {
            ...current.setup, unassignedAbilities: current.setup.unassignedAbilities.filter((id) => id !== ability),
          } }),
        }
      }, { required: true, min: isFree ? undefined : 1, max: isFree ? undefined : 30 })}
      {!isFree && kind === 'ability' && assigned && field(locale === 'ru' ? `${label}: своё значение` : `${label} Override`, character.abilityOverrides[ability] ?? null,
        (current, value) => {
          const overrides = { ...current.abilityOverrides }
          if (value === null) delete overrides[ability]
          else overrides[ability] = value
          return { ...current, abilityOverrides: overrides }
        }, { min: 1, max: 30 })}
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

  if (selection.kind === 'skill') {
    const id = selection.id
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
    return closeable(label, <>
      {isFree ? field(`${label} Bonus`, base, (current, value) => {
        const free = current.free ?? createFreeCharacterData()
        const skillBonuses = { ...free.skillBonuses }
        if (value === null) delete skillBonuses[id]
        else skillBonuses[id] = value
        return { ...current, free: { ...free, skillBonuses } }
      }) : <>
        <FreeField label="Proficiency">
          <select value={proficiency} onChange={(event) => setSkill(record?.customBonus ?? null, event.target.value as SkillProficiencyLevel)}>
            <option value="none">None</option><option value="proficient">Proficient</option><option value="expertise">Expertise</option>
          </select>
        </FreeField>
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
        <FreeField label="Condition or effect">
          <input value={effectName} onChange={event => setEffectName(event.target.value)} />
        </FreeField>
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
          ...(!isFree && ready && {
            maxHpOverride: value, calculatedMaxHp: current.calculatedMaxHp ?? current.maxHp,
          }),
          ...(current.setup && { setup: { ...current.setup, hpUnset: false } }),
        }, { required: true, min: isFree ? 0 : 1 })}
      {!isFree && character.maxHpOverride !== undefined && <>
        <small>{locale === 'ru' ? 'Расчётный максимум' : 'Calculated maximum'}: {character.calculatedMaxHp}</small>
        <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) => {
          if (current.calculatedMaxHp === undefined) throw new Error('Missing calculated maximum HP')
          const { maxHpOverride: _override, calculatedMaxHp, ...rest } = current
          return { ...rest, maxHp: calculatedMaxHp, currentHp: Math.min(current.currentHp, calculatedMaxHp) }
        })}>{locale === 'ru' ? 'Использовать расчётный максимум ОЗ' : 'Use calculated HP maximum'}</button>
      </>}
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
        <FreeField label="Automation">
          <select value={character.automationMode ?? 'automatic'} onChange={(event) => {
            const automationMode = event.target.value === 'manual' ? 'manual' : 'automatic'
            updateCharacter((current) => ({ ...current, automationMode }))
          }}>
            <option value="manual">Manual</option>
            <option value="automatic">Automatic (with confirmation)</option>
          </select>
        </FreeField>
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
          ...(current.subclassId && !subclassAvailable(current.classId, value) && value !== current.level && { subclassId: null, ...(current.free && {
            free: { ...current.free, customProfile: { ...current.free.customProfile, subclassId: undefined } },
          }) }),
        }, { required: true, min: 1, max: isFree ? undefined : Math.max(campaignRules?.maxLevel ?? 20, character.level) })}
      {field('Experience', character.experience, (current, value) =>
        value === null ? current : { ...current, experience: value }, { required: true, min: 0 })}
    </>)
  }

  if (selection.kind === 'spellMechanics') {
    return closeable(m.catalog.spellSettings, <SpellMechanicsEditor
      character={character} spellSlots={spellSlots} spellSaveDC={spellSaveDC} spellAttack={spellAttack}
      spellAbility={spellAbility} updateCharacter={updateCharacter} onNavigate={onNavigate}
      onAdjustSpellSlot={onAdjustSpellSlot} />)
  }

  if (selection.kind === 'contentDetails' || selection.kind === 'editContent') {
    const item = buildCatalog(character, DND_2024_PRESET, [], listLibrary())
      .find(({ definition, onCharacter }) => onCharacter && definition.id === selection.id)?.definition
    const feature = item && item.category !== 'skill' ? findCharacterFeature(character, item) : undefined
    if (!item) return closeable(m.catalog.itemNotFound, <p role="alert">{m.catalog.itemNotFound}</p>)
    if (selection.kind === 'editContent') return closeable(m.catalog.editItem(item.name),
      <ElementForm item={item} initialCategory={item.category} recoveryEvents={DND_2024_PRESET.recoveryEvents}
        resourceNames={characterResources(character).map((resource) => resource.name)}
        classes={campaignRules?.classes ?? CLASSES} species={campaignRules?.species ?? SPECIES} onCancel={onClose}
        onSave={(edited) => {
          updateCharacter((current) => saveCustomElement(current, edited))
          onClose()
        }} />)
    return closeable(item.name, <div className="content-details">
      <ElementDetails item={item} recoveryEvents={DND_2024_PRESET.recoveryEvents} />
      <ElementUsage character={character} item={item} updateCharacter={updateCharacter} />
      {feature?.maxUses != null && <div className="sheet-feature-uses">
        <button type="button" className="sheet-chip-btn" aria-label={m.useFeature(feature.name)}
          disabled={(feature.usesRemaining ?? feature.maxUses) <= 0}
          onClick={() => onAdjustFeatureUses(feature.id, -1)}>−</button>
        <span>{feature.usesRemaining ?? feature.maxUses}/{feature.maxUses}</span>
        <button type="button" className="sheet-chip-btn" aria-label={m.restoreFeature(feature.name)}
          disabled={(feature.usesRemaining ?? feature.maxUses) >= feature.maxUses}
          onClick={() => onAdjustFeatureUses(feature.id, 1)}>+</button>
      </div>}
      {item.source.kind === 'custom' && <button type="button" className="sheet-btn"
        onClick={() => onNavigate({ kind: 'editContent', id: item.id })}>{m.catalog.editItem(item.name)}</button>}
    </div>)
  }

  if (selection.kind === 'spellDetails' || selection.kind === 'editSpell' || selection.kind === 'castSpell') {
    const item = buildCatalog(character, DND_2024_PRESET, [], listLibrary())
      .find((entry) => entry.onCharacter && entry.definition.id === selection.id && entry.definition.category === 'spell')
      ?.definition
    return closeable(item ? selection.kind === 'spellDetails' ? item.name
      : selection.kind === 'editSpell' ? m.catalog.editItem(item.name) : m.catalog.castSpell(item.name) : m.manageSpells, item
      ? selection.kind === 'spellDetails'
        ? <SpellDetails character={character} item={item} recoveryEvents={DND_2024_PRESET.recoveryEvents}
          hasSlots={spellSlots.some(Boolean) || Boolean(pactSlots?.capacity)} onEdit={() => onNavigate({ kind: 'editSpell', id: item.id })}
          onCast={() => onNavigate({ kind: 'castSpell', id: item.id })} updateCharacter={updateCharacter} />
        : selection.kind === 'castSpell'
        ? <SpellCasting character={character} item={item} spellSlots={spellSlots} updateCharacter={updateCharacter} />
        : <ElementForm item={item} initialCategory="spell" recoveryEvents={DND_2024_PRESET.recoveryEvents}
        resourceNames={characterResources(character).map((resource) => resource.name)}
        classes={campaignRules?.classes ?? CLASSES} species={campaignRules?.species ?? SPECIES} onCancel={onClose}
        onSave={(edited) => {
          updateCharacter((current) => current.spells.some((spell) => spell.spellId === edited.id)
            ? saveCharacterSpell(current, edited) : saveCustomElement(current, edited))
          onClose()
        }} />
      : <p role="alert">{m.catalog.itemNotFound}</p>)
  }

  if (selection.kind !== 'resources') {
    return closeable(selection.kind === 'abilities' ? m.manageAbilities :
      selection.kind === 'spells' ? m.manageSpells : m.manageSkills,
      <GameCatalog
        character={character}
        preset={DND_2024_PRESET}
        classes={campaignRules?.classes ?? CLASSES}
        species={campaignRules?.species ?? SPECIES}
        characterItems={dnd2024CharacterItems(character, cls,
          campaignRules?.species.find((species) => species.id === character.speciesId) ?? getSpecies(character.speciesId))}
        suggestedSpellIds={dnd2024SuggestedSpellIds(character.classId)}
        initialCategories={selection.kind === 'abilities' ? ['ability', 'feature', 'trait', 'custom']
          : selection.kind === 'spells' ? ['spell'] : ['skill']}
        updateCharacter={updateCharacter}
      />, undefined, selection.kind === 'spells'
        ? `${cls?.name ?? character.classId} · ${DND_2024_PRESET.name}` : undefined)
  }

  return closeable('Manage Resources',
    <ResourceSection
      character={character}
      updateResources={(change) => updateCharacter((current) => current.ruleset === 'free' ? {
        ...current, free: { ...(current.free ?? createFreeCharacterData()), resources: change(characterResources(current)) },
      } : { ...current, resources: change(characterResources(current)) })}
    />,
  )
}
