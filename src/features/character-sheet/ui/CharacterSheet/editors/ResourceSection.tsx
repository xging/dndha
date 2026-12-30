import { useState, type FormEvent } from 'react'
import type { CharacterRecord, FreeResource } from '../../../domain/character'
import { characterResources } from '../../../domain/characterProfile'
import { parseFreeInteger } from '../../../domain/freeCharacter'
import { FreeNumberField } from './FreeNumberField'
import { FreeField } from './FreeField'
import { getClassResourceReferenceMaximum, getClassResources } from '../../../compendium/compactLibrary'
import { useI18n } from '../../../i18n/useI18n'

const RESOURCE_IDEAS = ['Mana', 'Energy', 'Rage', 'Focus', 'Charges', 'Stamina']

type Draft = { id?: string; name: string; max: number | null; isNew?: boolean; referenceMax?: number }

const ResourceEditor = ({ draft, onSave, onCancel }: {
  draft: Draft
  onSave: (draft: { id?: string; name: string; max: number }) => void
  onCancel: () => void
}) => {
  const { locale } = useI18n()
  const [name, setName] = useState(draft.name)
  const [number, setNumber] = useState(draft.max === null ? '' : String(draft.max))
  const [error, setError] = useState(false)
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const max = parseFreeInteger(number)
    if (!name.trim() || max === null || max < 0) return setError(true)
    onSave({ id: draft.id, name: name.trim(), max })
  }

  return (
    <form className="free-card" onSubmit={save} aria-label={`${draft.id && !draft.isNew ? 'Edit' : 'Add'} Resource`}>
      <FreeField label="Resource Name">
        <input required list="resource-ideas" value={name} onChange={(event) => setName(event.target.value)} />
      </FreeField>
      <datalist id="resource-ideas">
        {RESOURCE_IDEAS.map((idea) => <option key={idea} value={idea} />)}
      </datalist>
      <FreeField label="Maximum">
        <input type="number" step={1} min={0} required value={number}
          onChange={(event) => setNumber(event.target.value)} />
      </FreeField>
      {draft.referenceMax !== undefined && <small>
        {locale === 'ru'
          ? `Справочный максимум: ${draft.referenceMax}. Проверьте с мастером; автоматически не применяется.`
          : `Reference maximum: ${draft.referenceMax}. Verify against your table; not applied automatically.`}
      </small>}
      {error && <small role="alert">Enter a name and a valid whole number.</small>}
      <div className="free-actions">
        <button type="submit" className="sheet-btn">Save Resource</button>
        <button type="button" className="sheet-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export const ResourceSection = ({ character, updateResources }: {
  character: CharacterRecord
  updateResources: (change: (current: FreeResource[]) => FreeResource[]) => void
}) => {
  const [editor, setEditor] = useState<Draft | null>(null)
  const { locale } = useI18n()
  const suggestions = getClassResources(character.classId, character.subclassId, character.level)
    .filter((resource) => !characterResources(character).some((entry) => entry.id === resource.id))
  const referenceMax = (id: string) =>
    getClassResourceReferenceMaximum(character.classId, character.subclassId, character.level, id)
  const setCurrent = (id: string, change: (resource: FreeResource) => number) =>
    updateResources((current) => current.map((item) => item.id === id
      ? { ...item, current: Math.min(item.max, Math.max(0, change(item))) } : item))

  return (
    <section className="free-section" aria-label="Resources">
      <h2 className="sheet-section-title">Resources</h2>
      <button type="button" className="sheet-btn" onClick={() => setEditor({ name: '', max: null })}>Add Resource</button>
      {suggestions.map((resource) => {
        const name = resource.label.ru ?? resource.label.en
        if (!name) throw new Error(`Missing resource label: ${resource.id}`)
        return <button key={resource.id} type="button" className="sheet-btn"
          onClick={() => setEditor({ id: resource.id, name, max: null, isNew: true,
            referenceMax: referenceMax(resource.id) })}>Add {name}</button>
      })}
      {editor && <ResourceEditor key={editor.id ?? 'new'} draft={editor} onCancel={() => setEditor(null)}
        onSave={({ id, name, max }) => {
          const nextId = id ?? `free-resource-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
          updateResources((current) => id && !editor.isNew
            ? current.map((item) => item.id === id ? { id, name, max, current: Math.min(item.current, max) } : item)
            : [...current, { id: nextId, name, max, current: max }])
          setEditor(null)
        }} />}
      <div className="free-grid">
        {characterResources(character).map(({ id, name, current, max }) => (
          <article key={id} className="free-card">
            <strong>{name}</strong>
            {referenceMax(id) !== undefined && <small>{locale === 'ru'
              ? `Справочный максимум: ${referenceMax(id)} (требует проверки)`
              : `Reference maximum: ${referenceMax(id)} (requires review)`}</small>}
            <div className="free-actions">
              <span>{current} / {max}</span>
              <button type="button" className="sheet-btn" aria-label={`Decrease ${name}`} disabled={current === 0}
                onClick={() => setCurrent(id, (item) => item.current - 1)}>−</button>
              <button type="button" className="sheet-btn" aria-label={`Increase ${name}`} disabled={current === max}
                onClick={() => setCurrent(id, (item) => item.current + 1)}>+</button>
              <FreeNumberField label={`Current ${name}`} value={current} min={0} max={max}
                onCommit={(value) => { if (value !== null) setCurrent(id, () => value) }} />
            </div>
            <div className="free-actions">
              <button type="button" className="sheet-btn"
                onClick={() => setEditor({ id, name, max, referenceMax: referenceMax(id) })}>Edit {name}</button>
              <button type="button" className="sheet-btn" onClick={() => {
                if (editor?.id === id) setEditor(null)
                updateResources((list) => list.filter((item) => item.id !== id))
              }}>Remove {name}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
