import { useState, type FormEvent } from 'react'
import {
  GAME_ITEM_CATEGORIES,
  type GameItemCategory,
  type GameItemDefinition,
  type GameItemProperty,
  type GameItemUsage,
  type RecoveryEvent,
} from '../../domain/gameContent'
import { useI18n } from '../../i18n/useI18n'

const RESOURCE_IDEAS = ['Mana', 'Energy', 'Rage', 'Focus', 'Charges', 'Stamina']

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

export function ElementForm({ item, initialCategory, recoveryEvents, resourceNames, onSave, onCancel }: Props) {
  const { m } = useI18n()
  const t = m.catalog
  const [category, setCategory] = useState(item?.category ?? initialCategory)
  const [text, setText] = useState({
    name: item?.name ?? '', icon: item?.icon ?? '', group: item?.group ?? '', type: item?.type ?? '',
    description: item?.description ?? '', requirements: item?.requirements ?? '', effects: item?.effects ?? '',
    limit: item?.usage?.limit?.toString() ?? '', resource: item?.usage?.cost?.resource ?? '',
    amount: item?.usage?.cost?.amount.toString() ?? '', cooldown: item?.usage?.cooldown ?? '',
    condition: item?.usage?.condition ?? '',
  })
  const [manual, setManual] = useState(item?.usage?.manualTracking ?? false)
  const [restoreOn, setRestoreOn] = useState(item?.usage?.restoreOn ?? [])
  const [properties, setProperties] = useState<GameItemProperty[]>(item?.properties ?? [])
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
    const resource = text.resource.trim()
    if (!name) return setError(t.nameRequired)
    if (limit === null || amount === null) return setError(t.invalidNumber)
    if (Boolean(resource) !== (amount !== undefined)) return setError(t.incompleteCost)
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
      source: item?.source ?? { kind: 'custom', id: 'player', name: t.myContent },
      ...optional('icon'), ...optional('group'), ...optional('type'),
      ...optional('description'), ...optional('requirements'), ...optional('effects'),
      ...(kept.length > 0 && { properties: kept }),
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
      <div className="catalog-pair">
        {input('icon', t.icon, { maxLength: 4, placeholder: '✨' })}
        {input('type', t.type)}
        {input('group', t.group)}
      </div>
      {area('description', t.description)}
      {suggested.map((name) => (
        <label key={name} className="free-field">
          <span>{t.propertyLabels[name] ?? name}</span>
          <input value={propertyValue(name)} onChange={(event) => setSuggested(name, event.target.value)} />
        </label>
      ))}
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
      {area('effects', t.effects)}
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
