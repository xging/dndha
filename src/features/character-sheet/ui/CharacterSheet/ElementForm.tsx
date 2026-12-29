import { useState, type FormEvent } from 'react'
import {
  GAME_ITEM_CATEGORIES,
  type GameItemCategory,
  type GameItemDefinition,
  type GameItemProperty,
  type GameItemProgression,
  type GameEntityOption,
  type GameItemUsage,
  type RecoveryEvent,
} from '../../domain/gameContent'
import { useI18n } from '../../i18n/useI18n'

const RESOURCE_IDEAS = ['Mana', 'Energy', 'Rage', 'Focus', 'Charges', 'Stamina']
type ProgressionDraft = Omit<GameItemProgression, 'level'> & { level: string }

/** Stored names stay language-neutral; labels are translated on display. */
const SUGGESTED_PROPERTIES: Partial<Record<GameItemCategory, string[]>> = {
  spell: ['Level', 'Casting time', 'Range', 'Duration'],
  skill: ['Related attribute', 'Bonus'],
}

type Props = {
  item?: GameItemDefinition
  initialCategory: GameItemCategory
  recoveryEvents: readonly RecoveryEvent[]
  resourceNames: readonly string[]
  classes: readonly GameEntityOption[]
  species: readonly GameEntityOption[]
  onSave: (item: GameItemDefinition) => void
  onCancel: () => void
}

function createElementId() {
  return `custom-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

function wholeNumber(value: string, min: number): number | undefined | null {
  if (!value.trim()) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= min ? parsed : null
}

export function ElementForm({
  item, initialCategory, recoveryEvents, resourceNames,
  classes, species, onSave, onCancel,
}: Props) {
  const { m } = useI18n()
  const t = m.catalog
  const [category, setCategory] = useState(item?.category ?? initialCategory)
  const [text, setText] = useState({
    name: item?.name ?? '', icon: item?.icon ?? '', group: item?.group ?? '', type: item?.type ?? '',
    description: item?.description ?? '', requirements: item?.requirements ?? '', effects: item?.effects ?? '',
    limit: item?.usage?.limit?.toString() ?? '', resource: item?.usage?.cost?.resource ?? '',
    amount: item?.usage?.cost?.amount.toString() ?? '', cooldown: item?.usage?.cooldown ?? '',
    condition: item?.usage?.condition ?? '',
    recommendedLevel: item?.recommendedLevel?.toString() ?? '',
  })
  const [manual, setManual] = useState(item?.usage?.manualTracking ?? false)
  const [restoreOn, setRestoreOn] = useState(item?.usage?.restoreOn ?? [])
  const [properties, setProperties] = useState<GameItemProperty[]>(item?.properties ?? [])
  const [upgrades, setUpgrades] = useState<ProgressionDraft[]>(
    () => item?.upgrades?.map((entry) => ({ ...entry, level: String(entry.level) })) ?? [])
  const [scaling, setScaling] = useState<ProgressionDraft[]>(
    () => item?.scaling?.map((entry) => ({ ...entry, level: String(entry.level) })) ?? [])
  const [classAssociation, setClassAssociation] = useState<GameItemDefinition['classAssociation']>(
    item?.classAssociation ?? (item?.classIds?.length ? 'specific' : 'all'))
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(item?.classIds ?? [])
  const [raceAssociation, setRaceAssociation] = useState<GameItemDefinition['raceAssociation']>(
    item?.raceAssociation ?? item?.speciesAssociation ??
      (item?.raceIds?.length || item?.speciesIds?.length ? 'specific' : 'all'))
  const [selectedRaceIds, setSelectedRaceIds] = useState<string[]>(
    item?.raceIds ?? item?.speciesIds ?? [])
  const [error, setError] = useState<string | null>(null)

  const suggested = SUGGESTED_PROPERTIES[category] ?? []
  const propertyValue = (name: string) => properties.find((entry) => entry.name === name)?.value ?? ''
  const setSuggested = (name: string, value: string) => setProperties((current) =>
    current.some((entry) => entry.name === name)
      ? current.map((entry) => entry.name === name ? { ...entry, value } : entry)
      : [...current, { name, value }])

  const input = (key: keyof typeof text, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="free-field">
      <span>{label}</span>
      <input {...extra} value={text[key]} onChange={(event) => setText({ ...text, [key]: event.target.value })} />
    </label>
  )
  const area = (key: 'description' | 'requirements' | 'effects', label: string) => (
    <label className="free-field">
      <span>{label}</span>
      <textarea rows={key === 'description' ? 3 : 2} value={text[key]}
        onChange={(event) => setText({ ...text, [key]: event.target.value })} />
    </label>
  )

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = text.name.trim()
    const limit = wholeNumber(text.limit, 0)
    const amount = wholeNumber(text.amount, 1)
    const recommendedLevel = wholeNumber(text.recommendedLevel, 1)
    const resource = text.resource.trim()
    if (!name) return setError(t.nameRequired)
    if (limit === null || amount === null) return setError(t.invalidNumber)
    if (recommendedLevel === null) return setError(t.invalidRecommendedLevel)
    if (Boolean(resource) !== (amount !== undefined)) return setError(t.incompleteCost)
    const progressionEntries = (drafts: ProgressionDraft[]): GameItemProgression[] | null => {
      const entries: GameItemProgression[] = []
      for (const draft of drafts) {
        const level = wholeNumber(draft.level, 1)
        if (level == null || entries.some((entry) => entry.level === level)) return null
        const optionalFields = (['damage', 'range', 'duration', 'targets', 'effects', 'custom'] as const)
          .reduce<Partial<GameItemProgression>>((values, key) => {
            const value = draft[key]?.trim()
            return value ? { ...values, [key]: value } : values
          }, {})
        entries.push({ level, ...optionalFields })
      }
      return entries
    }
    const upgradeEntries = progressionEntries(upgrades)
    const scalingEntries = progressionEntries(scaling)
    if (!upgradeEntries || !scalingEntries) return setError(t.invalidProgression)
    const usage: GameItemUsage = {
      ...(limit !== undefined && { limit }),
      ...(resource && amount !== undefined && { cost: { resource, amount } }),
      ...(text.cooldown.trim() && { cooldown: text.cooldown.trim() }),
      ...(text.condition.trim() && { condition: text.condition.trim() }),
      ...(manual && { manualTracking: true }),
      ...(restoreOn.length > 0 && { restoreOn }),
    }
    const optional = (key: 'icon' | 'group' | 'type' | 'description' | 'requirements' | 'effects') =>
      text[key].trim() ? { [key]: text[key].trim() } : {}
    const kept = properties
      .map((entry) => ({ name: entry.name.trim(), value: entry.value.trim() }))
      .filter((entry) => entry.name && entry.value)
    onSave({
      id: item?.id ?? createElementId(),
      name,
      category,
      ...(recommendedLevel !== undefined && { recommendedLevel }),
      source: item?.source ?? { kind: 'custom', id: 'player', name: t.myContent },
      classAssociation,
      ...(classAssociation === 'specific' && { classIds: selectedClassIds }),
      raceAssociation,
      ...(raceAssociation === 'specific' && { raceIds: selectedRaceIds, speciesIds: selectedRaceIds }),
      ...optional('icon'), ...optional('group'), ...optional('type'),
      ...optional('description'), ...optional('requirements'), ...optional('effects'),
      ...(kept.length > 0 && { properties: kept }),
      ...(upgradeEntries.length > 0 && { upgrades: upgradeEntries }),
      ...(scalingEntries.length > 0 && { scaling: scalingEntries }),
      ...(Object.keys(usage).length > 0 && { usage }),
    })
  }

  return (
    <form className="free-card catalog-form" onSubmit={submit} noValidate
      aria-label={item ? t.editItem(item.name) : t.create}>
      {!item && <label className="free-field">
        <span>{t.kind}</span>
        <select value={category} onChange={(event) => {
          setCategory(event.target.value as GameItemCategory)
          setProperties((current) => current.filter((entry) => entry.value))
        }}>
          {GAME_ITEM_CATEGORIES.map((value) => <option key={value} value={value}>{t.categories[value]}</option>)}
        </select>
      </label>}
      {input('name', t.name, { 'aria-required': true })}
      {area('description', t.description)}
      {suggested.map((name) => (
        <label key={name} className="free-field">
          <span>{t.propertyLabels[name] ?? name}</span>
          <input value={propertyValue(name)} onChange={(event) => setSuggested(name, event.target.value)} />
        </label>
      ))}
      <details className="catalog-usage" open={Boolean(item && (
        item.icon || item.type || item.group || item.requirements || item.effects || item.recommendedLevel ||
        item.properties?.some(({ name }) => !suggested.includes(name)) ||
        (item.classAssociation && item.classAssociation !== 'all') ||
        (item.raceAssociation && item.raceAssociation !== 'all') ||
        (item.speciesAssociation && item.speciesAssociation !== 'all') ||
        item.classIds?.length || item.raceIds?.length || item.speciesIds?.length
      ))}>
        <summary>{t.optionalDetails}</summary>
        <p>{t.optionalDetailsHint}</p>
        <div className="catalog-pair">
          {input('icon', t.icon, { maxLength: 4, placeholder: '✨' })}
          {input('type', t.type)}
          {input('group', t.group)}
        </div>
        {properties.map((property, index) => suggested.includes(property.name) ? null : (
          <div key={index} className="catalog-pair">
            {(['name', 'value'] as const).map((key) => (
              <label key={key} className="free-field">
                <span>{key === 'name' ? t.propertyName : t.propertyValue}</span>
                <input value={property[key]} onChange={(event) => setProperties((current) => current.map(
                  (entry, at) => at === index ? { ...entry, [key]: event.target.value } : entry))} />
              </label>
            ))}
            <button type="button" className="sheet-btn" onClick={() =>
              setProperties((current) => current.filter((_, at) => at !== index))}>{t.removeProperty}</button>
          </div>
        ))}
        <button type="button" className="sheet-btn"
          onClick={() => setProperties((current) => [...current, { name: '', value: '' }])}>{t.addProperty}</button>
        {area('requirements', t.requirements)}
        {input('recommendedLevel', t.recommendedLevel, { inputMode: 'numeric' })}
        {area('effects', t.effects)}
        <fieldset className="catalog-associations">
          <legend>{t.classAssociation}</legend>
          <select aria-label={t.classAssociation} value={classAssociation} onChange={(event) =>
            setClassAssociation(event.target.value as NonNullable<GameItemDefinition['classAssociation']>)}>
            <option value="all">{t.allClasses}</option>
            <option value="specific">{t.specificClasses}</option>
            <option value="none">{t.noClassAssociation}</option>
          </select>
          {classAssociation === 'specific' && <div className="catalog-association-options">
            {classes.map((entry) => (
              <label key={entry.id} className="free-actions">
                <input type="checkbox" checked={selectedClassIds.includes(entry.id)} onChange={(event) => {
                  setSelectedClassIds((current) => event.target.checked
                    ? [...current, entry.id] : current.filter((id) => id !== entry.id))
                }} />
                {entry.name}
              </label>
            ))}
          </div>}
        </fieldset>
        <fieldset className="catalog-associations">
          <legend>{t.raceAssociation}</legend>
          <select aria-label={t.raceAssociation} value={raceAssociation} onChange={(event) =>
            setRaceAssociation(event.target.value as NonNullable<GameItemDefinition['raceAssociation']>)}>
            <option value="all">{t.allRaces}</option>
            <option value="specific">{t.specificRaces}</option>
            <option value="none">{t.noRaceAssociation}</option>
          </select>
          {raceAssociation === 'specific' && <div className="catalog-association-options">
            {species.map((entry) => (
              <label key={entry.id} className="free-actions">
                <input type="checkbox" checked={selectedRaceIds.includes(entry.id)} onChange={(event) => {
                  setSelectedRaceIds((current) => event.target.checked
                    ? [...current, entry.id] : current.filter((id) => id !== entry.id))
                }} />
                {entry.name}
              </label>
            ))}
          </div>}
        </fieldset>
      </details>
      {category === 'spell' && <details className="catalog-usage" open={Boolean(upgrades.length || scaling.length)}>
        <summary>{t.progression}</summary>
        <p>{t.progressionHint}</p>
        {([
          { title: t.upgrades, add: t.addUpgrade, levelLabel: t.upgradeLevel, values: upgrades, set: setUpgrades },
          { title: t.scaling, add: t.addScaling, levelLabel: t.scalingLevel, values: scaling, set: setScaling },
        ]).map(({ title, add, levelLabel, values, set }) => <fieldset key={title} className="catalog-associations">
          <legend>{title}</legend>
          {values.map((entry, index) => <fieldset key={index} className="catalog-associations">
            <legend>{`${title} ${index + 1}`}</legend>
            {([
              ['level', levelLabel], ['damage', t.damage], ['range', t.range], ['duration', t.duration],
              ['targets', t.targets], ['effects', t.effects], ['custom', t.customProperties],
            ] as const).map(([key, label]) => <label key={key} className="free-field">
              <span>{label}</span>
              <input value={entry[key] ?? ''} inputMode={key === 'level' ? 'numeric' : undefined}
                onChange={(event) => {
                  const value = event.target.value
                  set((current) => current.map((row, at) => at === index ? { ...row, [key]: value } : row))
                }} />
            </label>)}
            <button type="button" className="sheet-btn" onClick={() =>
              set((current) => current.filter((_, at) => at !== index))}>{t.removeProgression}</button>
          </fieldset>)}
          <button type="button" className="sheet-btn" onClick={() => set((current) => [...current, { level: '' }])}>{add}</button>
        </fieldset>)}
      </details>}
      <details className="catalog-usage" open={Boolean(item?.usage)}>
        <summary>{t.usage}</summary>
        <p>{t.usageHint}</p>
        {input('limit', t.limit, { inputMode: 'numeric' })}
        <div className="catalog-pair">
          {input('resource', t.costResource, { list: 'catalog-resources' })}
          {input('amount', t.costAmount, { inputMode: 'numeric' })}
        </div>
        <datalist id="catalog-resources">
          {[...new Set([...resourceNames, ...RESOURCE_IDEAS])].map((name) => <option key={name} value={name} />)}
        </datalist>
        {input('cooldown', t.cooldown)}
        {input('condition', t.condition)}
        <label className="free-actions">
          <input type="checkbox" checked={manual} onChange={(event) => setManual(event.target.checked)} />
          {t.manualTracking}
        </label>
        {recoveryEvents.map((event) => (
          <label key={event.id} className="free-actions">
            <input type="checkbox" checked={restoreOn.includes(event.id)} onChange={(change) => setRestoreOn(
              change.target.checked ? [...restoreOn, event.id] : restoreOn.filter((id) => id !== event.id))} />
            {t.restoredBy(event.name)}
          </label>
        ))}
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="free-actions">
        <button type="submit" className="sheet-btn">{t.saveItem}</button>
        <button type="button" className="sheet-btn" onClick={onCancel}>{m.cancel}</button>
      </div>
    </form>
  )
}
