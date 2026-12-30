import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
import {
  addToCharacter, buildCatalog, elementStatus, removeFromCharacter, saveCharacterSpell, saveCustomElement,
} from '../../domain/characterElements'
import { characterResources, profileLabel } from '../../domain/characterProfile'
import {
  catalogRecommendation,
  filterGameCatalog,
  GAME_ITEM_CATEGORIES,
  itemMatchesClass,
  itemMatchesRace,
  itemSpellLevel,
  type GameItemCategory,
  type GameItemDefinition,
  type GameEntityOption,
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
  classes: readonly GameEntityOption[]
  species: readonly GameEntityOption[]
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

export function GameCatalog({
  character, preset, characterItems, suggestedSpellIds, initialCategories = [],
  classes, species, updateCharacter,
}: Props) {
  const { m } = useI18n()
  const t = m.catalog
  const [library, setLibrary] = useState(listLibrary)
  const [search, setSearch] = useState('')
  // Empty means all. A section can open several related categories at once.
  const [categories, setCategories] = useState(initialCategories)
  const [type, setType] = useState('')
  const [sourceKind, setSourceKind] = useState<GameItemDefinition['source']['kind'] | ''>('')
  const [suggestedOnly, setSuggestedOnly] = useState(false)
  const [showAllRecommendations, setShowAllRecommendations] = useState(false)
  const [classFilter, setClassFilter] = useState('')
  const [raceFilter, setRaceFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [freeSelection, setFreeSelection] = useState(character.ruleset === 'free')
  const [editing, setEditing] = useState<{ item?: GameItemDefinition; onCharacter: boolean } | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [libraryFailed, setLibraryFailed] = useState(false)
  const [bulkMode, setBulkMode] = useState(false)
  const [pending, setPending] = useState<GameItemDefinition[]>([])

  const catalog = buildCatalog(character, preset, characterItems, library)
  const byItem = new Map(catalog.map((entry) => [entry.definition, entry]))
  const inCategory = filterGameCatalog(catalog.map((entry) => entry.definition), {})
    .filter((item) => !categories.length || categories.includes(item.category))
  const types = [...new Set(inCategory.flatMap((item) => item.type ? [item.type] : []))].sort()
  const levels = [...new Set(inCategory.flatMap((item) => {
    const level = item.category === 'spell' ? itemSpellLevel(item) : null
    return level === null ? [] : [level]
  }))].sort((a, b) => a - b)
  const classOptions = classes
  const raceOptions = species
  const currentClassName = profileLabel(character, 'classId')
  const currentRaceName = profileLabel(character, 'speciesId')
  const canSuggest = character.contentPreset !== 'none' &&
    suggestedSpellIds.size > 0 && categories.length === 1 && categories[0] === 'spell'
  const recommendationFor = (item: GameItemDefinition) => catalogRecommendation(item, character, suggestedSpellIds,
    preset.classRecommendationEligible?.(item, character) ?? true)
  const visible = filterGameCatalog(inCategory, {
    search, type: types.includes(type) ? type : undefined, sourceKind: sourceKind || undefined,
    classId: classFilter || undefined, raceId: raceFilter || undefined,
    level: levelFilter !== '' && levels.includes(Number(levelFilter)) ? Number(levelFilter) : undefined,
  }).filter((item) => !canSuggest || !suggestedOnly || item.source.kind === 'custom' ||
    recommendationFor(item).recommended || byItem.get(item)?.onCharacter)
    .filter((item) => levelFilter !== '3+' || (itemSpellLevel(item) ?? -1) >= 3)
  const visibleItems = new Set(visible)
  const recommendations = catalog
    .map((entry) => ({
      entry,
      recommendation: recommendationFor(entry.definition),
    }))
    .filter(({ entry, recommendation }) =>
      recommendation.recommended && !entry.onCharacter && visibleItems.has(entry.definition))
  const spellPicker = initialCategories.length === 1 && initialCategories[0] === 'spell'
  const featured = showAllRecommendations ? recommendations : recommendations.slice(0, 3)
  const featuredItems = new Set(featured.map(({ entry }) => entry.definition))
  const remaining = visible.filter((item) => !featuredItems.has(item))
  const categoryChanged = categories.length !== initialCategories.length ||
    categories.some((category) => !initialCategories.includes(category))
  const activeFilters = [classFilter, raceFilter, type, sourceKind, levelFilter, categoryChanged].filter(Boolean).length
  const resetFilters = () => {
    setSearch('')
    setCategories(initialCategories)
    setClassFilter('')
    setRaceFilter('')
    setLevelFilter('')
    setType('')
    setSourceKind('')
    setSuggestedOnly(false)
  }

  const keepInLibrary = (item: GameItemDefinition) => {
    const saved = saveToLibrary(item)
    setLibraryFailed(!saved)
    setLibrary(listLibrary())
    return saved
  }

  const renderItem = (item: GameItemDefinition, reason?: string) => {
    const { onCharacter, removable } = byItem.get(item)!
    const custom = item.source.kind === 'custom'
    const key = `${item.category}:${item.id}`
    const pendingItem = pending.some((entry) => entry.id === item.id && entry.category === item.category)
    const element = character.elements?.find(({ definition }) => definition.id === item.id)
    const status = element && elementStatus(character, element)
    const availability = status?.kind === 'no-resource' ? t.status.noResource(status.resource)
      : status?.kind === 'no-uses' ? t.status.noUses
        : status?.kind === 'cooldown' ? t.status.cooldown : null
    const mismatch = !freeSelection &&
      ((character.classId && !itemMatchesClass(item, character.classId)) ||
        (character.speciesId && !itemMatchesRace(item, character.speciesId)))

    return (
      <li key={key} className={`catalog-row${onCharacter ? ' is-added' : ''}`}>
        <details>
          <summary>
            <span className="catalog-item-heading">
              {item.icon && <span className="catalog-icon" aria-hidden="true">{item.icon}</span>}
              <span className="catalog-name">{item.name}</span>
            </span>
            <span className="catalog-meta">
              {[t.categories[item.category], item.type, item.source.name, onCharacter && t.added,
                availability, mismatch && t.mismatch].filter(Boolean).join(' · ')}
            </span>
            {reason && <span className="catalog-reason">{reason}</span>}
          </summary>
          <ElementDetails item={item} recoveryEvents={preset.recoveryEvents} />
          {(custom || (onCharacter && item.category === 'spell')) && <div className="free-actions">
            <button type="button" className="sheet-btn" onClick={() => setEditing({ item, onCharacter })}>
              {t.editItem(item.name)}
            </button>
            {custom && <button type="button" className="sheet-btn" onClick={() => {
              if (deleting !== key) return setDeleting(key)
              setPending((current) => current.filter((entry) => entry.id !== item.id || entry.category !== item.category))
              updateCharacter((current) => removeFromCharacter(current, item))
              setLibraryFailed(!deleteFromLibrary(item.id))
              setLibrary(listLibrary())
              setDeleting(null)
            }}>{deleting === key ? t.confirmDelete(item.name) : t.deleteItem(item.name)}</button>}
          </div>}
        </details>
        {onCharacter ? removable && (
          <button type="button" className="sheet-btn catalog-item-action"
            aria-label={removing === key ? t.confirmRemove(item.name) : t.removeItem(item.name)} onClick={() => {
            if (item.category === 'spell' && removing !== key) return setRemoving(key)
            if (custom && !library.some((entry) => entry.id === item.id) && !keepInLibrary(item)) return
            updateCharacter((current) => removeFromCharacter(current, item))
            setRemoving(null)
          }}>{removing === key ? t.confirmRemoveAction : t.remove}</button>
        ) : bulkMode ? (
          <button type="button" className="sheet-btn catalog-item-action" aria-pressed={pendingItem}
            aria-label={pendingItem ? t.deselectItem(item.name) : t.selectItem(item.name)} onClick={() => {
              setPending((current) => pendingItem
                ? current.filter((entry) => entry.id !== item.id || entry.category !== item.category)
                : [...current, item])
            }}>{pendingItem ? '✓' : '+'}</button>
        ) : (
          <button type="button" className="sheet-btn catalog-item-action" aria-label={t.addItem(item.name)}
            onClick={() => updateCharacter((current) => addToCharacter(current, item))}>
            {spellPicker ? '+' : t.add}
          </button>
        )}
      </li>
    )
  }

  if (editing) {
    const { item, onCharacter } = editing
    return (
      <ElementForm item={item} initialCategory={categories[0] ?? 'ability'} recoveryEvents={preset.recoveryEvents}
        resourceNames={characterResources(character).map((resource) => resource.name)}
        classes={classOptions} species={raceOptions}
        onCancel={() => setEditing(null)}
        onSave={(edited) => {
          const saved = { ...edited, updatedAt: Date.now() }
          if (!item && bulkMode) setPending((current) => [...current, saved])
          else if (onCharacter) updateCharacter((current) => current.spells.some((spell) => spell.spellId === saved.id)
            ? saveCharacterSpell(current, saved) : saveCustomElement(current, saved))
          setPending((current) => current.map((entry) => entry.id === saved.id ? saved : entry))
          if (!item || !onCharacter) keepInLibrary(saved)
          setEditing(null)
        }} />
    )
  }

  return (
    <section className={`catalog${initialCategories.includes('spell') ? ' catalog-spells' : ''}`} aria-label={t.title}>
      {spellPicker ? (
        <div className="catalog-picker-bar">
          <div className="catalog-picker-tabs" role="tablist" aria-label={t.kind}>
            <button type="button" role="tab" aria-selected={categories.includes('spell')}
              onClick={() => { setCategories(['spell']); setLevelFilter('') }}>{t.spellsTab}</button>
            <button type="button" role="tab" aria-selected={categories.includes('ability')}
              onClick={() => { setCategories(['ability']); setLevelFilter('') }}>{t.abilitiesTab}</button>
          </div>
          <div className="catalog-picker-actions">
            <button type="button" className="sheet-btn catalog-picker-icon-action" aria-label={t.create}
              title={t.create} onClick={() => setEditing({ onCharacter: true })}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            {!bulkMode && <button type="button" className="sheet-btn catalog-bulk-toggle catalog-picker-icon-action"
              aria-label={t.selectMultiple} title={t.selectMultiple} onClick={() => setBulkMode(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
            </button>}
          </div>
        </div>
      ) : (
        <>
          <div className="catalog-intro">
            <p>{t.browseHint}</p>
            <button type="button" className="sheet-btn" onClick={() => setEditing({ onCharacter: true })}>{t.create}</button>
          </div>
          {!bulkMode && <button type="button" className="sheet-btn catalog-bulk-toggle"
            onClick={() => setBulkMode(true)}>{t.selectMultiple}</button>}
        </>
      )}
      {libraryFailed && <p role="alert">{t.libraryFailed}</p>}
      {spellPicker && categories.includes('spell') && (
        <div className="catalog-spell-levels" role="group" aria-label={t.spellLevelFilters}>
          <button type="button" aria-pressed={levelFilter === ''} onClick={() => setLevelFilter('')}>{t.all}</button>
          {levels.includes(0) && <button type="button" aria-pressed={levelFilter === '0'}
            onClick={() => setLevelFilter('0')}>{m.cantrips}</button>}
          {[1, 2].filter((level) => levels.includes(level)).map((level) => (
            <button key={level} type="button" aria-pressed={levelFilter === String(level)}
              onClick={() => setLevelFilter(String(level))}>{m.spellLevel(level)}</button>
          ))}
          {levels.some((level) => level >= 3) && <button type="button" aria-pressed={levelFilter === '3+'}
            onClick={() => setLevelFilter('3+')}>3+</button>}
        </div>
      )}
      {!spellPicker && <label className="free-field catalog-search">
        <span>{t.search}</span>
        <input type="search" value={search} placeholder={t.search}
          onChange={(event) => setSearch(event.target.value)} />
      </label>}
      <details className="catalog-filter-panel">
        <summary>{t.filters}{activeFilters > 0 && <span>{t.filterCount(activeFilters)}</span>}</summary>
        <div className="catalog-filter-content">
          {spellPicker && <label className="free-field catalog-search">
            <span>{t.search}</span>
            <input type="search" value={search} placeholder={t.search}
              onChange={(event) => setSearch(event.target.value)} />
          </label>}
          <div className="catalog-filters" role="group" aria-label={t.kind}>
            {(['', ...GAME_ITEM_CATEGORIES] as const).map((value) => (
              <button key={value} type="button" className="catalog-filter"
                aria-pressed={value ? categories.includes(value) : !categories.length}
                onClick={() => {
                  setCategories(value ? [value] : [])
                  setLevelFilter('')
                }}>{value ? t.categories[value] : t.all}</button>
            ))}
          </div>
          {canSuggest && <label className="free-actions">
            <input type="checkbox" checked={suggestedOnly} onChange={(event) => setSuggestedOnly(event.target.checked)} />
            {t.suggestedOnly}
          </label>}
          <div className="catalog-pair">
            <label className="free-field">
              <span>{t.class}</span>
              <select value={classFilter} onChange={(event) => {
                setClassFilter(event.target.value)
                if (event.target.value) setSuggestedOnly(false)
              }}>
                <option value="">{t.allClasses}</option>
                {classOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                {character.classId && !classOptions.some((entry) => entry.id === character.classId) &&
                  <option value={character.classId}>{currentClassName}</option>}
              </select>
            </label>
            <label className="free-field">
              <span>{t.race}</span>
              <select value={raceFilter} onChange={(event) => setRaceFilter(event.target.value)}>
                <option value="">{t.allRaces}</option>
                {raceOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                {character.speciesId && !raceOptions.some((entry) => entry.id === character.speciesId) &&
                  <option value={character.speciesId}>{currentRaceName}</option>}
              </select>
            </label>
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
            {levels.length > 0 && <label className="free-field">
              <span>{m.level}</span>
              <select value={levels.includes(Number(levelFilter)) ? levelFilter : ''}
                onChange={(event) => setLevelFilter(event.target.value)}>
                <option value="">{t.all}</option>
                {levels.map((level) => <option key={level} value={level}>{m.spellLevel(level)}</option>)}
              </select>
            </label>}
          </div>
          <div className="catalog-settings">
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
            <label className="free-actions">
              <input type="checkbox" checked={freeSelection} onChange={(event) => setFreeSelection(event.target.checked)} />
              {t.freeMode}
            </label>
            <p className="catalog-free-note">{t.freeModeHint}</p>
          </div>
        </div>
      </details>
      <p className="catalog-result-count" aria-live="polite">{t.results(visible.length)}</p>
      <div className="catalog-recommended">
        <div className="catalog-section-heading">
          <h3>{t.recommendedForCharacter}</h3>
          <p>{t.recommendedHint}</p>
        </div>
        {featured.length === 0 ? <p className="catalog-empty">
          {search || activeFilters ? t.noMatchingRecommendations : t.noRecommendations}
        </p> : (
          <ul className="catalog-list">
            {featured.map(({ entry, recommendation }) => {
              const labels = {
                class: t.reasonClass(currentClassName),
                race: t.reasonRace(currentRaceName),
                suggestedSpell: t.reasonSuggestedSpell,
                raceTrait: t.reasonRaceTrait,
                classFeature: t.reasonClassFeature,
                subclass: t.reasonSubclass,
              }
              return renderItem(entry.definition, recommendation.reasons.map((reason) => labels[reason]).join(' · '))
            })}
          </ul>
        )}
        {recommendations.length > 3 && <button type="button" className="catalog-show-more"
          aria-expanded={showAllRecommendations} onClick={() => setShowAllRecommendations((current) => !current)}>
          {showAllRecommendations ? t.showFewerRecommendations : t.showAllRecommendations(recommendations.length)}
        </button>}
      </div>
      <div className="catalog-section-heading"><h3>{featured.length ? t.remainingResults : t.allResults}</h3></div>
      {visible.length === 0 && <div className="catalog-empty">
        <p>{t.empty}</p>
        <button type="button" className="sheet-btn" onClick={resetFilters}>{t.resetFilters}</button>
      </div>}
      {visible.length > 0 && remaining.length === 0 && <p className="catalog-empty">{t.noOtherResults}</p>}
      <ul className="catalog-list">
        {remaining.map((item) => renderItem(item))}
      </ul>
      {bulkMode && <div className="catalog-bulk-actions">
        <span aria-live="polite">{t.selectedCount(pending.length)}</span>
        <button type="button" className="sheet-btn" onClick={() => {
          setPending([])
          setBulkMode(false)
        }}>{t.cancelSelection}</button>
        <button type="button" className="sheet-btn" disabled={pending.length === 0} onClick={() => {
          updateCharacter((current) => pending.reduce(addToCharacter, current))
          setPending([])
          setBulkMode(false)
        }}>{t.addSelected}</button>
      </div>}
    </section>
  )
}
