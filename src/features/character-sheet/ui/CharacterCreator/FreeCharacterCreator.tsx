import { useState, type FormEvent, type ReactNode } from 'react'
import { resolveCampaignRules } from '../../domain/campaignRules'
import { ABILITY_IDS, createCharacterRecord, createFreeCharacterData, type AbilityScores } from '../../domain/character'
import { FREE_PROFILE_FIELDS, freeProfileLabel, parseFreeInteger, type FreeProfileField } from '../../domain/freeCharacter'
import { PORTRAIT_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'
import { FreeCharacterEntries } from '../CharacterSheet/FreeCharacterEntries'
import type { CharacterCreatorProps } from './CharacterCreator'
import { ABILITY_LABELS, emptyAbilities } from './creatorModel'

const CUSTOM = ':custom'

export function FreeCharacterCreator({
  existing, campaignRules, onSave, onCancel, modePicker,
}: CharacterCreatorProps & { modePicker: ReactNode }) {
  const rules = campaignRules ?? resolveCampaignRules(null)
  const [draftCharacter, setDraftCharacter] = useState(() => existing ?? createCharacterRecord({
    name: '', ruleset: 'free', speciesId: '', classId: '', backgroundId: '',
    abilities: emptyAbilities(0), maxHp: 0,
    campaignId: rules.pack.id, campaignName: rules.pack.name, campaignVersion: rules.pack.version,
  }))
  const [name, setName] = useState(existing?.name ?? '')
  const [portrait, setPortrait] = useState(existing?.portraitDataUrl ?? null)
  const [profile, setProfile] = useState(() => Object.fromEntries(
    FREE_PROFILE_FIELDS.map(([field]) => [field, existing?.free?.customProfile[field] ? CUSTOM : existing?.[field] ?? '']),
  ))
  const [customProfile, setCustomProfile] = useState(existing?.free?.customProfile ?? {})
  const [scores, setScores] = useState(() => Object.fromEntries(
    ABILITY_IDS.map((ability) => [ability, existing ? String(existing.abilities[ability]) : '']),
  ))
  const [level, setLevel] = useState(String(existing?.level ?? 1))
  const [maxHp, setMaxHp] = useState(String(existing?.maxHp ?? 0))
  const [error, setError] = useState<string | null>(null)
  const [portraitError, setPortraitError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const options = { speciesId: rules.species, classId: rules.classes, backgroundId: rules.backgrounds }
  const catalogId = (field: FreeProfileField) => profile[field] === CUSTOM ? '' : profile[field]

  const uploadPortrait = async (file: File) => {
    setUploading(true)
    setPortraitError(null)
    try {
      setPortrait(await readImageAsWebp(file, PORTRAIT_MAX_SIDE))
    } catch (issue) {
      setPortraitError(issue instanceof Error ? issue.message : 'Could not load portrait.')
    } finally {
      setUploading(false)
    }
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy || uploading) return
    const parsedLevel = parseFreeInteger(level)
    const parsedHp = parseFreeInteger(maxHp)
    const parsedScores = ABILITY_IDS.map((id) => [id, parseFreeInteger(scores[id])] as const)
    if (!name.trim() || parsedLevel === null || parsedLevel < 1 || parsedHp === null || parsedHp < 0 ||
      parsedScores.some(([, score]) => score === null)) {
      setError('Enter a name and a whole number for each score, level and maximum HP.')
      return
    }

    const profileLabels = Object.fromEntries(FREE_PROFILE_FIELDS.flatMap(([field]) => {
      const id = catalogId(field)
      if (!id) return []
      const label = options[field].find((option) => option.id === id)?.name ??
        (existing ? freeProfileLabel(existing, field) : id)
      return [[field, label]]
    }))
    const base = {
      name: name.trim(), portraitDataUrl: portrait, level: parsedLevel, maxHp: parsedHp,
      speciesId: catalogId('speciesId'), classId: catalogId('classId'), backgroundId: catalogId('backgroundId'),
      abilities: Object.fromEntries(parsedScores) as AbilityScores,
    }
    setBusy(true)
    setError(null)
    try {
      await onSave({
        ...draftCharacter,
        ...base,
        currentHp: existing ? Math.min(existing.currentHp, parsedHp) : parsedHp,
        free: {
          ...(draftCharacter.free ?? createFreeCharacterData()),
          customProfile: Object.fromEntries(FREE_PROFILE_FIELDS.flatMap(([field]) => {
            const value = customProfile[field]?.trim()
            return profile[field] === CUSTOM && value ? [[field, value]] : []
          })),
          profileLabels,
        },
      })
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not save character.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="creator-shell">
      <div className="creator-inner">
        <header className="creator-header">
          <h1 className="creator-title">{existing ? 'Edit Free Character' : 'Create Character'}</h1>
          <button type="button" className="creator-btn is-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        </header>
        <form id="free-character-profile" className="creator-section" onSubmit={(event) => void save(event)}>
          {modePicker}
          <label className="creator-field">
            <span className="creator-label">Character Name</span>
            <input className="creator-input" required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="creator-field">
            <span className="creator-label">Portrait</span>
            <div className="creator-portrait-row">
              <span className="creator-portrait-preview" aria-hidden="true">
                {portrait ? <img src={portrait} alt="" /> : name.trim().charAt(0).toUpperCase()}
              </span>
              <label className="creator-btn" htmlFor="free-creator-portrait">Upload portrait</label>
              <input
                hidden id="free-creator-portrait" type="file" accept="image/*" disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void uploadPortrait(file)
                  event.target.value = ''
                }}
              />
              {portrait && <button type="button" className="creator-btn" onClick={() => setPortrait(null)} disabled={uploading}>Remove portrait</button>}
            </div>
            {portraitError && <p role="alert">{portraitError}</p>}
          </div>
          {FREE_PROFILE_FIELDS.map(([field, label]) => {
            const missing = existing?.[field] && !options[field].some(({ id }) => id === existing[field])
            return (
              <div className="creator-field" key={field}>
                <label className="creator-field">
                  <span className="creator-label">{label}</span>
                  <select className="creator-input" value={profile[field]} onChange={(event) =>
                    setProfile({ ...profile, [field]: event.target.value })
                  }>
                    <option value="">None</option>
                    <option value={CUSTOM}>Custom</option>
                    {options[field].map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                    {missing && existing && <option value={existing[field]}>{freeProfileLabel(existing, field)}</option>}
                  </select>
                </label>
                {profile[field] === CUSTOM && (
                  <input className="creator-input" aria-label={`Custom ${label}`} value={customProfile[field] ?? ''}
                    onChange={(event) => setCustomProfile({ ...customProfile, [field]: event.target.value })} />
                )}
              </div>
            )
          })}
          <div className="creator-ability-grid">
            {ABILITY_IDS.map((id) => (
              <label className="creator-field" key={id}>
                <span className="creator-label">{ABILITY_LABELS[id]}</span>
                <input className="creator-input" type="number" step={1} required value={scores[id]}
                  onChange={(event) => setScores({ ...scores, [id]: event.target.value })} />
              </label>
            ))}
            <label className="creator-field">
              <span className="creator-label">Level</span>
              <input className="creator-input" type="number" min={1} step={1} required value={level}
                onChange={(event) => setLevel(event.target.value)} />
            </label>
            <label className="creator-field">
              <span className="creator-label">Maximum HP</span>
              <input className="creator-input" type="number" min={0} step={1} required value={maxHp}
                onChange={(event) => setMaxHp(event.target.value)} />
            </label>
          </div>
        </form>
        {!existing && (
          <div className="free-creator-entries">
            <FreeCharacterEntries
              character={{ ...draftCharacter, classId: catalogId('classId') }}
              characterClass={rules.classes.find(({ id }) => id === catalogId('classId'))}
              data={draftCharacter.free ?? createFreeCharacterData()}
              updateCharacter={setDraftCharacter}
              updateData={(change) => setDraftCharacter((current) => ({
                ...current, free: change(current.free ?? createFreeCharacterData()),
              }))}
              creating
            />
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="creator-footer">
          <button form="free-character-profile" type="submit" className="creator-btn is-primary" disabled={busy || uploading}>
            {busy ? 'Saving…' : existing ? 'Save Changes' : 'Create Character'}
          </button>
        </div>
      </div>
    </main>
  )
}
