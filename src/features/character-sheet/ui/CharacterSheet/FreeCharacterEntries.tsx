import { useState, type FormEvent, type ReactNode } from 'react'
import { getBackground, getFeat, getSpecies, getSpell, getSubclass, SPELLS, type ClassDefinition, type SpeciesDefinition } from '../../compendium'
import { freeSpellSuggestions } from '../../compendium/freeSpellSuggestions'
import type { CharacterFeatureRecord, CharacterRecord, FreeResource } from '../../domain/character'
import { characterResources } from '../../domain/characterProfile'
import { parseFreeInteger } from '../../domain/freeCharacter'
import { FreeNumberField } from './FreeNumberField'

type Props = {
  character: CharacterRecord
  section: 'abilities' | 'spells' | 'resources'
  characterClass?: ClassDefinition
  species?: SpeciesDefinition
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  updateResources: (change: (current: FreeResource[]) => FreeResource[]) => void
}

type EntryKind = 'Ability' | 'Spell' | 'Resource'

type EntryDraft = {
  kind: EntryKind
  id?: string
  name: string
  description: string
  number: number | null
}

function EntryEditor({ draft, onSave, onCancel }: {
  draft: EntryDraft
  onSave: (draft: EntryDraft) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(draft.name)
  const [description, setDescription] = useState(draft.description)
  const [number, setNumber] = useState(draft.number === null ? '' : String(draft.number))
  const [error, setError] = useState(false)
  const isResource = draft.kind === 'Resource'
  const numberLabel = draft.kind === 'Spell' ? 'Spell Level' : isResource ? 'Maximum' : 'Maximum Uses'
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseFreeInteger(number)
    if (!name.trim() || (parsed === null ? isResource || number !== '' : parsed < 0)) {
      setError(true)
      return
    }
    onSave({ ...draft, name: name.trim(), description: description.trim(), number: parsed })
  }

  return (
    <form className="free-card" onSubmit={save} aria-label={`${draft.id ? 'Edit' : 'Add'} ${draft.kind}`}>
      <label className="free-field">
        <span>{draft.kind} Name</span>
        <input required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      {!isResource && <label className="free-field">
        <span>Description</span>
        <textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>}
      <label className="free-field">
        <span>{numberLabel}</span>
        <input type="number" step={1} min={0} required={isResource} value={number}
          onChange={(event) => setNumber(event.target.value)} />
      </label>
      {error && <small role="alert">Enter a name and a valid whole number.</small>}
      <div className="free-actions">
        <button type="submit" className="sheet-btn">Save {draft.kind}</button>
        <button type="button" className="sheet-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function Counter({ name, current, max, onChange }: {
  name: string
  current: number
  max: number
  onChange: (value: number, asDelta?: boolean) => void
}) {
  return (
    <div className="free-actions">
      <span>{current} / {max}</span>
      <button type="button" className="sheet-btn" aria-label={`Decrease ${name}`} disabled={current === 0} onClick={() => onChange(-1, true)}>−</button>
      <button type="button" className="sheet-btn" aria-label={`Increase ${name}`} disabled={current === max} onClick={() => onChange(1, true)}>+</button>
      <FreeNumberField label={`Current ${name}`} value={current} min={0} max={max}
        onCommit={(value) => { if (value !== null) onChange(value) }} />
    </div>
  )
}

function EntryCard({ name, description, children }: { name: string; description?: string; children?: ReactNode }) {
  return (
    <article className="free-card">
      {description ? <details><summary>{name}</summary><p className="free-description">{description}</p></details> : <strong>{name}</strong>}
      {children}
    </article>
  )
}

function createEntryId(kind: EntryKind) {
  return `free-${kind.toLowerCase()}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

function setCounter(current: number, max: number, value: number, asDelta?: boolean) {
  return Math.min(max, Math.max(0, asDelta ? current + value : value))
}

export function FreeCharacterEntries({ character, section, characterClass, species, updateCharacter, updateResources }: Props) {
  const [editor, setEditor] = useState<EntryDraft | null>(null)
  const [search, setSearch] = useState('')
  const [spellId, setSpellId] = useState('')
  const [showAllSpells, setShowAllSpells] = useState(false)

  const newEntry = (kind: EntryKind) => setEditor({ kind, name: '', description: '', number: null })
  const saveEntry = (draft: EntryDraft) => {
    const id = draft.id ?? createEntryId(draft.kind)
    if (draft.kind === 'Resource') {
      const max = draft.number ?? 0
      updateResources((current) => {
        const resource: FreeResource = { id, name: draft.name, current: max, max }
        return draft.id ? current.map((item) =>
          item.id === id ? { ...resource, current: Math.min(item.current, max) } : item,
        ) : [...current, resource]
      })
    } else if (draft.kind === 'Spell') {
      const custom = { name: draft.name, description: draft.description, level: draft.number }
      updateCharacter((current) => ({
        ...current,
        spells: draft.id ? current.spells.map((item) =>
          item.spellId === id ? { ...item, custom } : item,
        ) : [...current.spells, { spellId: id, prepared: false, custom }],
      }))
    } else {
      const maxUses = draft.number
      updateCharacter((current) => ({
        ...current,
        features: draft.id ? current.features.map((item) => item.id === id ? {
          ...item, name: draft.name, description: draft.description, maxUses,
          usesRemaining: maxUses === null ? null : Math.min(item.usesRemaining ?? maxUses, maxUses),
        } : item) : [...current.features, {
          id, source: 'custom', name: draft.name, description: draft.description,
          maxUses, usesRemaining: maxUses, recharge: null,
        }],
      }))
    }
    setEditor(null)
  }

  const editActions = (draft: EntryDraft, onRemove: () => void) => (
    <div className="free-actions">
      <button type="button" className="sheet-btn" onClick={() => setEditor(draft)}>Edit {draft.name}</button>
      <button type="button" className="sheet-btn" onClick={() => {
        if (editor?.id === draft.id) setEditor(null)
        onRemove()
      }}>Remove {draft.name}</button>
    </div>
  )

  const renderEditor = (kind: EntryKind) => editor?.kind === kind && (
    <EntryEditor key={editor.id ?? editor.kind} draft={editor} onSave={saveEntry} onCancel={() => setEditor(null)} />
  )
  type Suggestion = Pick<CharacterFeatureRecord, 'id' | 'name' | 'description' | 'source'>
  const speciesRef = species ?? getSpecies(character.speciesId)
  const subclass = character.subclassId ? getSubclass(character.subclassId) : undefined
  const background = getBackground(character.backgroundId)
  const feat = background ? getFeat(background.originFeatId) : undefined
  const suggestions: { label: string; entries: Suggestion[] }[] = []
  if (characterClass) suggestions.push({
    label: characterClass.name,
    entries: characterClass.features.map((feature, index) => ({
      ...feature, id: `class-${characterClass.id}-${index}`, source: 'class',
    })),
  })
  if (speciesRef) suggestions.push({
    label: speciesRef.name,
    entries: speciesRef.traits.map((trait, index) => ({
      ...trait, id: `species-${speciesRef.id}-${index}`, source: 'species',
    })),
  })
  if (subclass) suggestions.push({
    label: subclass.name, entries: [{ ...subclass, id: `subclass-${subclass.id}`, source: 'subclass' }],
  })
  if (feat && background) suggestions.push({
    label: background.name, entries: [{ ...feat, id: `feat-${feat.id}`, source: 'feat' }],
  })
  const hasFeature = (record: CharacterRecord, feature: Suggestion) => record.features.some((entry) =>
    entry.id === feature.id || (entry.source === feature.source && entry.name === feature.name),
  )
  const suggestedSpells = freeSpellSuggestions(character.classId)
  const isAllSpells = showAllSpells || suggestedSpells.length === 0
  const availableSpells = (isAllSpells ? SPELLS : suggestedSpells).filter((spell) =>
    spell.name.toLowerCase().includes(search.trim().toLowerCase()) &&
    !character.spells.some((known) => known.spellId === spell.id),
  )
  const selectedSpell = availableSpells.find((spell) => spell.id === spellId)

  return (
    <>
      {section === 'resources' && <section className="free-section" aria-label="Resources">
        <h2 className="sheet-section-title">Resources</h2>
        <button type="button" className="sheet-btn" onClick={() => newEntry('Resource')}>Add Resource</button>
        {renderEditor('Resource')}
        <div className="free-grid">
          {characterResources(character).map((resource) => (
            <EntryCard key={resource.id} name={resource.name}>
              <Counter name={resource.name} current={resource.current} max={resource.max}
                onChange={(value, asDelta) => updateResources((current) => current.map((item) => item.id === resource.id
                  ? { ...item, current: setCounter(item.current, item.max, value, asDelta) } : item))} />
              {editActions({ kind: 'Resource', ...resource, number: resource.max, description: '' }, () =>
                updateResources((current) => current.filter(({ id }) => id !== resource.id)),
              )}
            </EntryCard>
          ))}
        </div>
      </section>}
      {section === 'abilities' && <section className="free-section" aria-label="Abilities and features">
        <h2 className="sheet-section-title">Abilities &amp; Features</h2>
        <button type="button" className="sheet-btn" onClick={() => newEntry('Ability')}>Add Custom Ability</button>
        {renderEditor('Ability')}
        {suggestions.map(({ label, entries }, index) => {
          const available = entries.filter((entry) => !hasFeature(character, entry))
          return available.length > 0 && (
          <details key={`${label}-${index}`} className="free-card">
            <summary>{label} Suggestions</summary>
            <div className="free-grid">
              {available.map((feature) => (
                <EntryCard key={feature.id} name={feature.name} description={feature.description}>
                  <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) =>
                    hasFeature(current, feature) ? current : {
                      ...current, features: [...current.features, {
                        ...feature, usesRemaining: null, maxUses: null, recharge: null,
                      }],
                    },
                  )}>Add {feature.name}</button>
                </EntryCard>
              ))}
            </div>
          </details>
          )
        })}
        <div className="free-grid">
          {character.features.map((ability) => (
            <EntryCard key={ability.id} name={ability.name} description={ability.description}>
              {ability.maxUses !== null && <Counter name={ability.name} current={ability.usesRemaining ?? 0} max={ability.maxUses}
                onChange={(value, asDelta) => updateCharacter((current) => ({
                  ...current, features: current.features.map((item) => item.id === ability.id && item.maxUses !== null
                    ? { ...item, usesRemaining: setCounter(item.usesRemaining ?? 0, item.maxUses, value, asDelta) } : item),
                }))} />}
              {editActions({ kind: 'Ability', ...ability, number: ability.maxUses }, () =>
                updateCharacter((current) => ({ ...current, features: current.features.filter(({ id }) => id !== ability.id) })),
              )}
            </EntryCard>
          ))}
        </div>
      </section>}
      {section === 'spells' && <section className="free-section" aria-label="Spellbook">
        <h2 className="sheet-section-title">Spellbook</h2>
            <button type="button" className="sheet-btn" onClick={() => newEntry('Spell')}>Add Custom Spell</button>
            <details className="free-card">
              <summary>Spell Catalog</summary>
              {suggestedSpells.length > 0 && (
                <label className="free-actions">
                  <input type="checkbox" checked={showAllSpells} onChange={(event) => setShowAllSpells(event.target.checked)} />
                  Browse all classes
                </label>
              )}
              <label className="free-field">
                <span>Search {isAllSpells ? 'Spells' : `${characterClass?.name ?? 'Class'} Suggestions`}</span>
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <label className="free-field">
                <span>Catalog Spell</span>
                <select value={selectedSpell?.id ?? ''} onChange={(event) => setSpellId(event.target.value)}>
                  <option value="">{availableSpells.length ? 'Select a spell' : 'No matches'}</option>
                  {availableSpells.map((spell) => <option key={spell.id} value={spell.id}>{spell.name}</option>)}
                </select>
              </label>
              {selectedSpell && <p>{selectedSpell.description}</p>}
              <button type="button" className="sheet-btn" disabled={!selectedSpell} onClick={() => {
                if (!selectedSpell) return
                updateCharacter((current) => current.spells.some((known) => known.spellId === selectedSpell.id)
                  ? current : { ...current, spells: [...current.spells, { spellId: selectedSpell.id, prepared: false }] })
                setSpellId('')
              }}>Add Catalog Spell</button>
            </details>
        {renderEditor('Spell')}
        <div className="free-grid">
          {character.spells.map(({ spellId: id, custom }) => {
            const spell = custom ?? getSpell(id)
            const name = spell?.name ?? id
            const remove = () => updateCharacter((current) => ({
              ...current, ...(current.concentrationSpellId === id && { concentrationSpellId: null }),
              spells: current.spells.filter((item) => item.spellId !== id),
            }))
            const catalogSpell = custom ? undefined : getSpell(id)
            const description = catalogSpell ? [
              catalogSpell.description,
              [catalogSpell.school, catalogSpell.castingTime, catalogSpell.range, catalogSpell.components, catalogSpell.duration].join(' · '),
              catalogSpell.higherLevel,
            ].filter(Boolean).join('\n\n') : custom?.description
            return (
              <EntryCard key={id} name={name} description={description}>
                {spell?.level != null && <small>{spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`}</small>}
                {custom ? editActions({ kind: 'Spell', id, ...custom, number: custom.level }, remove) :
                  <button type="button" className="sheet-btn" onClick={remove}>Remove {name}</button>}
              </EntryCard>
            )
          })}
        </div>
      </section>}
    </>
  )
}
