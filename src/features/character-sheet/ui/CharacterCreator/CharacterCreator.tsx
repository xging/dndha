import { useId, useState, type FormEvent } from 'react'
import { Button, Icon, NumberStepper, RpgFrame, RpgMasthead, RpgPageBackdrop, SegmentedControl, SelectionPicker } from '@/design-system'
import { getSkill } from '../../compendium/skills'
import { useTheme } from '../../../../shared/theme/ThemeContext'
import { resolveClassAsset } from '../../../../shared/theme/classAssets'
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
import { CreatorField } from './CreatorField'
import { CharacterTheme } from '../CharacterTheme'
import './CharacterCreator.css'

export type CharacterCreatorProps = {
  existing?: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  onSave: (record: CharacterRecord) => Promise<void>
  onCancel: () => void
}

const CUSTOM = ':custom'

export const CharacterProfileForm = ({ existing, campaignRules, onSave, onCancel }: CharacterCreatorProps) => {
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
  const theme = useTheme()
  const identityTitleId = useId()
  const settingsTitleId = useId()

  const free = mode === 'free'
  const classId = choices.classId === CUSTOM ? '' : choices.classId
  const suggestedLanguages = rules.species.find((species) => species.id === choices.speciesId)?.languages ?? []
  const cap = profileLevelCap(mode, rules, existing)
  const givenLevel = level.trim() === '' ? initialProfileLevel(mode, rules) : Number(level)

  const changeChoice = (field: ProfileCatalogField, value: string) => {
    setChoices((current) => ({ ...current, [field]: value, ...(field === 'classId' ? { subclassId: '' } : {}) }))
    if (field === 'classId') setCustom((current) => ({ ...current, subclassId: '' }))
  }

  const renderPicker = (field: ProfileCatalogField, label: string) => {
    if (field === 'subclassId' && classId && !subclassAvailable(classId, givenLevel)) return null
    if (field === 'subclassId' && !classId && (!free || givenLevel < 3)) return null
    const options = profileOptions(field, classId, rules)
    const selected = choices[field]
    const missingOption = selected && selected !== CUSTOM && !options.some(({ id }) => id === selected)
    const iconName = field === 'speciesId' ? 'characters' : field === 'backgroundId' ? 'book' : 'star'
    const icon = (id: string) => {
      const asset = field === 'classId' ? resolveClassAsset(theme?.theme.assets?.classBanners, id) : undefined
      return asset ? <img src={asset} alt="" /> : <Icon name={iconName} />
    }
    return (
      <div className="creator-field" key={field}>
        <SelectionPicker
          label={label}
          value={selected}
          displayValue={selected === CUSTOM ? custom[field]?.trim() || 'Custom' : undefined}
          options={[
            { id: '', label: 'None', description: 'Choose later', icon: icon('') },
            ...options.map((option) => ({
              id: option.id,
              label: option.name,
              description: 'speed' in option ? `${option.size} · Speed ${option.speed} ft`
                : 'hitDie' in option ? `Hit die d${option.hitDie} · ${option.primaryAbilities.map((ability) => ability.toUpperCase()).join(' / ')}`
                  : 'skillIds' in option ? option.skillIds.map((id) => getSkill(id)?.name ?? id).join(' · ')
                    : `Available at level ${option.selectionLevel}`,
              icon: icon(option.id),
            })),
            ...(free ? [{ id: CUSTOM, label: 'Custom', description: `Enter your own ${label.toLowerCase()}`, icon: icon('') }] : []),
            ...(missingOption ? [{ id: selected, label: existing ? profileLabel(existing, field) : selected, icon: icon(selected) }] : []),
          ]}
          onChange={(value) => changeChoice(field, value)}
        />
        {free && selected === CUSTOM && <input className="creator-input" aria-label={`Custom ${label}`}
          value={custom[field] ?? ''} onChange={(event) => {
            setCustom({ ...custom, [field]: event.target.value, ...(field === 'classId' ? { subclassId: '' } : {}) })
            if (field === 'classId') setChoices((current) => ({ ...current, subclassId: '' }))
          }} />}
      </div>
    )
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
      <section className="creator-group" aria-labelledby={identityTitleId}>
        <h2 id={identityTitleId}>Character Identity</h2>
        <CreatorField label="Character Name">
          <input className="creator-input creator-input--name" required value={name} onChange={(event) => setName(event.target.value)} />
        </CreatorField>
        {PROFILE_CATALOG_FIELDS.map(([field, label]) => renderPicker(field, label))}
      </section>

      <section className="creator-group" aria-labelledby={settingsTitleId}>
        <h2 id={settingsTitleId}>Character Settings</h2>
        {!existing && <SegmentedControl label="Character mode" value={mode}
          options={[{ value: 'dnd-5e-2024', label: 'D&D 5e 2024' }, { value: 'free', label: 'Free' }]}
          onChange={(value) => {
          const next = value === 'free' ? 'free' : 'dnd-5e-2024'
          setMode(next)
          if (!editedLevel) setLevel(String(initialProfileLevel(next, rules)))
          if (next !== 'free') setChoices((previous) => ({
            ...previous,
            speciesId: previous.speciesId === CUSTOM ? '' : previous.speciesId,
            classId: previous.classId === CUSTOM ? '' : previous.classId,
            subclassId: previous.subclassId === CUSTOM ? '' : previous.subclassId,
            backgroundId: previous.backgroundId === CUSTOM ? '' : previous.backgroundId,
          }))
        }} />}
        {mode !== 'free' && <SegmentedControl label="Automation" value={automationMode}
          options={[{ value: 'manual', label: 'Manual' }, { value: 'automatic', label: 'Automatic (with confirmation)' }]}
          onChange={(value) => setAutomationMode(value === 'automatic' ? 'automatic' : 'manual')} />}
        <NumberStepper label="Level" value={level} min={1} max={cap} fallback={initialProfileLevel(mode, rules)}
          onChange={(value) => {
            setEditedLevel(true)
            setLevel(value)
          }} />
      </section>

      <details className="creator-details">
        <summary>Additional Details</summary>
        <div className="creator-details__fields">
          <div className="creator-ability-grid">
            {PROFILE_TEXT_FIELDS.map(([field, label]) => (
              <CreatorField key={field} label={label}>
                <input className="creator-input" value={details[field]}
                  onChange={(event) => setDetails({ ...details, [field]: event.target.value })} />
              </CreatorField>
            ))}
          </div>
          <CreatorField label="Languages">
            <input className="creator-input" value={languages} placeholder="Separate languages with commas"
              onChange={(event) => setLanguages(event.target.value)} />
            {suggestedLanguages.length > 0 && <small className="creator-hint">Species languages: {suggestedLanguages.join(', ')}</small>}
          </CreatorField>
        </div>
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="creator-footer">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving || !name.trim()}>
          {saving ? 'Saving…' : existing ? 'Save Changes' : 'Create Character'}
        </Button>
      </div>
    </form>
  )
}

export const CharacterCreator = (props: CharacterCreatorProps) => {
  return (
    <CharacterTheme>
      <RpgPageBackdrop className="creator-shell">
        <RpgMasthead title={props.existing ? 'Edit Character' : 'Create Character'} />
        <main className="creator-inner">
          <RpgFrame className="creator-form-frame">
            <CharacterProfileForm {...props} />
          </RpgFrame>
        </main>
      </RpgPageBackdrop>
    </CharacterTheme>
  )
}
