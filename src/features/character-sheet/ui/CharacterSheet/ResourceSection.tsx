import { useState, type FormEvent } from 'react'
import type { CharacterRecord, FreeResource } from '../../domain/character'
import { characterResources } from '../../domain/characterProfile'
import { parseFreeInteger } from '../../domain/freeCharacter'
import { FreeNumberField } from './FreeNumberField'

const RESOURCE_IDEAS = ['Mana', 'Energy', 'Rage', 'Focus', 'Charges', 'Stamina']

type Draft = { id?: string; name: string; max: number | null }

function ResourceEditor({ draft, onSave, onCancel }: {
  draft: Draft
  onSave: (draft: { id?: string; name: string; max: number }) => void
  onCancel: () => void
}) {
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
    <form className="free-card" onSubmit={save} aria-label={`${draft.id ? 'Edit' : 'Add'} Resource`}>
      <label className="free-field">
        <span>Resource Name</span>
        <input required list="resource-ideas" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <datalist id="resource-ideas">
        {RESOURCE_IDEAS.map((idea) => <option key={idea} value={idea} />)}
      </datalist>
      <label className="free-field">
        <span>Maximum</span>
        <input type="number" step={1} min={0} required value={number}
          onChange={(event) => setNumber(event.target.value)} />
      </label>
      {error && <small role="alert">Enter a name and a valid whole number.</small>}
      <div className="free-actions">
        <button type="submit" className="sheet-btn">Save Resource</button>
        <button type="button" className="sheet-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export function ResourceSection({ character, updateResources }: {
  character: CharacterRecord
  updateResources: (change: (current: FreeResource[]) => FreeResource[]) => void
}) {
  const [editor, setEditor] = useState<Draft | null>(null)
  const setCurrent = (id: string, change: (resource: FreeResource) => number) =>
    updateResources((current) => current.map((item) => item.id === id
      ? { ...item, current: Math.min(item.max, Math.max(0, change(item))) } : item))

  return (
    <section className="free-section" aria-label="Resources">
      <h2 className="sheet-section-title">Resources</h2>
      <button type="button" className="sheet-btn" onClick={() => setEditor({ name: '', max: null })}>Add Resource</button>
      {editor && <ResourceEditor key={editor.id ?? 'new'} draft={editor} onCancel={() => setEditor(null)}
        onSave={({ id, name, max }) => {
          const nextId = id ?? `free-resource-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
          updateResources((current) => id
            ? current.map((item) => item.id === id ? { id, name, max, current: Math.min(item.current, max) } : item)
            : [...current, { id: nextId, name, max, current: max }])
          setEditor(null)
        }} />}
      <div className="free-grid">
        {characterResources(character).map(({ id, name, current, max }) => (
          <article key={id} className="free-card">
            <strong>{name}</strong>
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
              <button type="button" className="sheet-btn" onClick={() => setEditor({ id, name, max })}>Edit {name}</button>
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
