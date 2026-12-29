import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
import {
  addToCharacter, buildCatalog, elementStatus, removeFromCharacter, saveCustomElement,
} from '../../domain/characterElements'
import { characterResources } from '../../domain/characterProfile'
import {
  filterGameCatalog,
  GAME_ITEM_CATEGORIES,
  type GameItemCategory,
  type GameItemDefinition,
  type GameRulesPreset,
} from '../../domain/gameContent'
import { useI18n } from '../../i18n/useI18n'
import { deleteFromLibrary, listLibrary, saveToLibrary } from '../../services/elementLibrary'
import { ElementDetails } from './ElementDetails'
import { ElementForm } from './ElementForm'
import './GameCatalog.css'

type Props = {
  character: CharacterRecord
  preset: GameRulesPreset
  characterItems: readonly GameItemDefinition[]
  suggestedSpellIds: ReadonlySet<string>
  initialCategories?: readonly GameItemCategory[]
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

export function GameCatalog({
  character, preset, characterItems, suggestedSpellIds, initialCategories = [], updateCharacter,
}: Props) {
  const { m } = useI18n()
  const t = m.catalog
  const [library, setLibrary] = useState(listLibrary)
  const [search, setSearch] = useState('')
  // Empty means all. A section can open several related categories at once.
  const [categories, setCategories] = useState(initialCategories)
  const [type, setType] = useState('')
  const [sourceKind, setSourceKind] = useState<GameItemDefinition['source']['kind'] | ''>('')
  const [suggestedOnly, setSuggestedOnly] = useState(true)
  const [editing, setEditing] = useState<{ item?: GameItemDefinition; onCharacter: boolean } | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [libraryFailed, setLibraryFailed] = useState(false)

  const catalog = buildCatalog(character, preset, characterItems, library)
  const byItem = new Map(catalog.map((entry) => [entry.definition, entry]))
  const inCategory = filterGameCatalog(catalog.map((entry) => entry.definition), {})
    .filter((item) => !categories.length || categories.includes(item.category))
  const types = [...new Set(inCategory.flatMap((item) => item.type ? [item.type] : []))].sort()
  const canSuggest = character.contentPreset !== 'none' &&
    suggestedSpellIds.size > 0 && categories.length === 1 && categories[0] === 'spell'
  const visible = filterGameCatalog(inCategory, {
    search, type: types.includes(type) ? type : undefined, sourceKind: sourceKind || undefined,
  }).filter((item) => !canSuggest || !suggestedOnly || item.source.kind === 'custom' ||
    suggestedSpellIds.has(item.id) || byItem.get(item)?.onCharacter)

  const keepInLibrary = (item: GameItemDefinition) => {
    setLibraryFailed(!saveToLibrary(item))
    setLibrary(listLibrary())
  }

  if (editing) {
    const { item, onCharacter } = editing
    return (
      <ElementForm item={item} initialCategory={categories[0] ?? 'ability'} recoveryEvents={preset.recoveryEvents}
        resourceNames={characterResources(character).map((resource) => resource.name)}
        onCancel={() => setEditing(null)}
        onSave={(edited) => {
          const saved = { ...edited, updatedAt: Date.now() }
          // A new item goes straight to the character; an unused library item stays in the library.
          if (onCharacter) updateCharacter((current) => saveCustomElement(current, saved))
          keepInLibrary(saved)
          setEditing(null)
        }} />
    )
  }

  return (
    <section className="catalog" aria-label={t.title}>
      <button type="button" className="sheet-btn" onClick={() => setEditing({ onCharacter: true })}>{t.create}</button>
      {libraryFailed && <p role="alert">{t.libraryFailed}</p>}
      {character.ruleset === 'free' && <label className="free-field">
        <span>{t.readyContent}</span>
        <select value={character.contentPreset ?? ''} onChange={(event) => {
          const off = event.target.value === 'none'
          updateCharacter((current) => ({ ...current, contentPreset: off ? 'none' : undefined }))
        }}>
          <option value="">{preset.name}</option>
          <option value="none">{t.noReadyContent}</option>
        </select>
      </label>}
      <label className="free-field">
        <span>{t.search}</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className="catalog-filters" role="group" aria-label={t.kind}>
        {(['', ...GAME_ITEM_CATEGORIES] as const).map((value) => (
          <button key={value} type="button" className="catalog-filter"
            aria-pressed={value ? categories.includes(value) : !categories.length}
            onClick={() => setCategories(value ? [value] : [])}>{value ? t.categories[value] : t.all}</button>
        ))}
      </div>
      <div className="catalog-pair">
        <label className="free-field">
          <span>{t.type}</span>
          <select value={types.includes(type) ? type : ''} onChange={(event) => setType(event.target.value)}>
            <option value="">{t.all}</option>
            {types.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="free-field">
          <span>{t.source}</span>
          <select value={sourceKind} onChange={(event) => setSourceKind(event.target.value as typeof sourceKind)}>
            <option value="">{t.all}</option>
            <option value="preset">{t.presetContent}</option>
            <option value="custom">{t.myContent}</option>
          </select>
        </label>
      </div>
      {canSuggest && <label className="free-actions">
        <input type="checkbox" checked={suggestedOnly} onChange={(event) => setSuggestedOnly(event.target.checked)} />
        {t.suggestedOnly}
      </label>}
      {visible.length === 0 && <p>{t.empty}</p>}
      <ul className="catalog-list">
        {visible.map((item) => {
          const { onCharacter, removable } = byItem.get(item)!
          const custom = item.source.kind === 'custom'
          const key = `${item.category}:${item.id}`
          const element = character.elements?.find(({ definition }) => definition.id === item.id)
          const status = element && elementStatus(character, element)
          const availability = status?.kind === 'no-resource' ? t.status.noResource(status.resource)
            : status?.kind === 'no-uses' ? t.status.noUses
              : status?.kind === 'cooldown' ? t.status.cooldown : null
          return (
            <li key={key} className={`catalog-row${onCharacter ? ' is-added' : ''}`}>
              <details>
                <summary>
                  {item.icon && <span className="catalog-icon" aria-hidden="true">{item.icon}</span>}
                  <span className="catalog-name">{item.name}</span>
                  <span className="catalog-meta">
                    {[t.categories[item.category], item.source.name, onCharacter && t.added, availability]
                      .filter(Boolean).join(', ')}
                  </span>
                </summary>
                <ElementDetails item={item} recoveryEvents={preset.recoveryEvents} />
                {custom && <div className="free-actions">
                  <button type="button" className="sheet-btn" onClick={() => setEditing({ item, onCharacter })}>
                    {t.editItem(item.name)}
                  </button>
                  <button type="button" className="sheet-btn" onClick={() => {
                    if (deleting !== key) return setDeleting(key)
                    updateCharacter((current) => removeFromCharacter(current, item))
                    setLibraryFailed(!deleteFromLibrary(item.id))
                    setLibrary(listLibrary())
                    setDeleting(null)
                  }}>{deleting === key ? t.confirmDelete(item.name) : t.deleteItem(item.name)}</button>
                </div>}
              </details>
              {onCharacter ? removable && (
                <button type="button" className="sheet-btn" aria-label={t.removeItem(item.name)} onClick={() => {
                  // Keep user-authored content so removing it from a character never loses it.
                  if (custom) keepInLibrary(item)
                  updateCharacter((current) => removeFromCharacter(current, item))
                }}>{t.remove}</button>
              ) : (
                <button type="button" className="sheet-btn" aria-label={t.addItem(item.name)}
                  onClick={() => updateCharacter((current) => addToCharacter(current, item))}>{t.add}</button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
