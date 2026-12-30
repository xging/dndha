import { useState, type FormEvent } from 'react'
import { resolveCampaignRules, type ResolvedCampaignRules } from '../../domain/campaignRules'
import type { CharacterRecord, RulesetId } from '../../domain/character'
import {
  applyCharacterProfile,
  emptyCharacterProfile,
  initialProfileLevel,
  PROFILE_CATALOG_FIELDS,
  PROFILE_TEXT_FIELDS,
  profileLabel,
  profileLevelCap,
  profileOptions,
  subclassAvailable,
  type CharacterProfileInput,
  type ProfileCatalogField,
} from '../../domain/characterProfile'
import './CharacterCreator.css'

export type CharacterCreatorProps = {
  existing?: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  onSave: (record: CharacterRecord) => Promise<void>
  onCancel: () => void
}

const CUSTOM = ':custom'

export function CharacterProfileForm({ existing, campaignRules, onSave, onCancel }: CharacterCreatorProps) {
  const rules = campaignRules ?? resolveCampaignRules(null)
  const [mode, setMode] = useState<RulesetId>(existing?.ruleset ?? 'dnd-5e-2024')
  const [automationMode, setAutomationMode] = useState(existing?.automationMode ?? 'manual')
  const [name, setName] = useState(existing?.name ?? '')
  const [level, setLevel] = useState(String(existing?.level ?? initialProfileLevel(mode, rules)))
  const [editedLevel, setEditedLevel] = useState(false)
  const [details, setDetails] = useState(existing?.profile ?? emptyCharacterProfile)
  const [languages, setLanguages] = useState(existing?.profile?.languages.join(', ') ?? '')
  const [choices, setChoices] = useState<Record<ProfileCatalogField, string>>(() => ({
    speciesId: existing?.free?.customProfile.speciesId ? CUSTOM : existing?.speciesId ?? '',
    classId: existing?.free?.customProfile.classId ? CUSTOM : existing?.classId ?? '',
    subclassId: existing?.free?.customProfile.subclassId ? CUSTOM : existing?.subclassId ?? '',
    backgroundId: existing?.free?.customProfile.backgroundId ? CUSTOM : existing?.backgroundId ?? '',
  }))
  const [custom, setCustom] = useState(existing?.free?.customProfile ?? {})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const free = mode === 'free'
  const classId = choices.classId === CUSTOM ? '' : choices.classId
  const suggestedLanguages = rules.species.find((species) => species.id === choices.speciesId)?.languages ?? []
  const cap = profileLevelCap(mode, rules, existing)
  const givenLevel = level.trim() === '' ? initialProfileLevel(mode, rules) : Number(level)

  const changeChoice = (field: ProfileCatalogField, value: string) => {
    setChoices((current) => ({ ...current, [field]: value, ...(field === 'classId' ? { subclassId: '' } : {}) }))
    if (field === 'classId') setCustom((current) => ({ ...current, subclassId: '' }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    const catalogChoices = { ...choices }
    const customChoices: CharacterProfileInput['custom'] = {}
    for (const [field] of PROFILE_CATALOG_FIELDS) {
      if (catalogChoices[field] !== CUSTOM) continue
      catalogChoices[field] = ''
      if (free) customChoices[field] = custom[field]
    }
    const chosenLanguages = new Map<string, string>()
    for (const raw of languages.split(/[,;\n]/)) {
      const value = raw.trim()
      if (value && !chosenLanguages.has(value.toLowerCase())) chosenLanguages.set(value.toLowerCase(), value)
    }
    setError(null)
    setSaving(true)
    try {
      await onSave(applyCharacterProfile({
        name, ruleset: mode, level: givenLevel, choices: catalogChoices, custom: customChoices, automationMode,
        details: {
          ...details,
          ...Object.fromEntries(PROFILE_TEXT_FIELDS.map(([field]) => [field, details[field].trim()])),
          languages: [...chosenLanguages.values()],
        },
      }, rules, existing))
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not save character.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="creator-section" aria-label="Basic information" onSubmit={(event) => void submit(event)}>
      {!existing && <label className="creator-field">
        <span className="creator-label">Character mode</span>
        <select className="creator-select" value={mode} onChange={(event) => {
          const next = event.target.value === 'free' ? 'free' : 'dnd-5e-2024'
          setMode(next)
          if (!editedLevel) setLevel(String(initialProfileLevel(next, rules)))
          if (next !== 'free') setChoices((previous) => ({
            ...previous,
            speciesId: previous.speciesId === CUSTOM ? '' : previous.speciesId,
            classId: previous.classId === CUSTOM ? '' : previous.classId,
            subclassId: previous.subclassId === CUSTOM ? '' : previous.subclassId,
            backgroundId: previous.backgroundId === CUSTOM ? '' : previous.backgroundId,
          }))
        }}>
          <option value="dnd-5e-2024">D&amp;D 5e 2024</option>
          <option value="free">Free</option>
        </select>
      </label>}
      {mode !== 'free' && <label className="creator-field">
        <span className="creator-label">Automation</span>
        <select className="creator-select" value={automationMode}
          onChange={(event) => setAutomationMode(event.target.value === 'automatic' ? 'automatic' : 'manual')}>
          <option value="manual">Manual</option>
          <option value="automatic">Automatic (with confirmation)</option>
        </select>
      </label>}
      <label className="creator-field">
        <span className="creator-label">Character Name</span>
        <input className="creator-input" required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="creator-field">
        <span className="creator-label">Level</span>
        <input className="creator-input" type="number" step={1} min={1} max={cap} value={level}
          placeholder={String(initialProfileLevel(mode, rules))} onChange={(event) => {
            setEditedLevel(true)
            setLevel(event.target.value)
          }} />
      </label>
      {PROFILE_CATALOG_FIELDS.map(([field, label]) => {
        if (field === 'subclassId' && classId && !subclassAvailable(classId, givenLevel)) return null
        if (field === 'subclassId' && !classId && (!free || givenLevel < 3)) return null
        const options = profileOptions(field, classId, rules)
        const selected = choices[field]
        const missingOption = selected && selected !== CUSTOM && !options.some(({ id }) => id === selected)
        return (
          <div className="creator-field" key={field}>
            <label className="creator-field">
              <span className="creator-label">{label}</span>
              <select className="creator-select" value={selected} onChange={(event) => changeChoice(field, event.target.value)}>
                <option value="">None</option>
                {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                {free && <option value={CUSTOM}>Custom</option>}
                {missingOption && <option value={selected}>{existing ? profileLabel(existing, field) : selected}</option>}
              </select>
            </label>
            {free && selected === CUSTOM && <input className="creator-input" aria-label={`Custom ${label}`}
              value={custom[field] ?? ''} onChange={(event) => {
                setCustom({ ...custom, [field]: event.target.value, ...(field === 'classId' ? { subclassId: '' } : {}) })
                if (field === 'classId') setChoices((current) => ({ ...current, subclassId: '' }))
              }} />}
          </div>
        )
      })}
      <div className="creator-ability-grid">
        {PROFILE_TEXT_FIELDS.map(([field, label]) => (
          <label key={field} className="creator-field">
            <span className="creator-label">{label}</span>
            <input className="creator-input" value={details[field]}
              onChange={(event) => setDetails({ ...details, [field]: event.target.value })} />
          </label>
        ))}
      </div>
      <label className="creator-field">
        <span className="creator-label">Languages</span>
        <input className="creator-input" value={languages} placeholder="Separate languages with commas"
          onChange={(event) => setLanguages(event.target.value)} />
        {suggestedLanguages.length > 0 && <small className="creator-hint">Species languages: {suggestedLanguages.join(', ')}</small>}
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="creator-footer">
        <button type="button" className="creator-btn is-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="creator-btn is-primary" disabled={saving || !name.trim()}>
          {saving ? 'Saving…' : existing ? 'Save Changes' : 'Create Character'}
        </button>
      </div>
    </form>
  )
}

export function CharacterCreator(props: CharacterCreatorProps) {
  return (
    <main className="creator-shell">
      <div className="creator-inner">
        <header className="creator-header">
          <h1 className="creator-title">{props.existing ? 'Edit Character' : 'Create Character'}</h1>
        </header>
        <CharacterProfileForm {...props} />
      </div>
    </main>
  )
}
