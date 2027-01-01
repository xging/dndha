import { useMemo, useState } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import {
  addToCharacter, buildCatalog, removeFromCharacter, saveCharacterSpell, saveCustomElement,
} from '../../../domain/characterElements'
import { characterResources, profileLabel } from '../../../domain/characterProfile'
import {
  catalogRecommendation,
  filterGameCatalog,
  itemSpellLevel,
  type GameItemCategory,
  type GameItemDefinition,
  type GameEntityOption,
  type GameRulesPreset,
} from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { deleteFromLibrary, listLibrary, loadLibrary, saveToLibrary } from '../../../services/elementLibrary'
import { ElementForm } from './ElementForm'
import { GameCatalogFilters } from './GameCatalogFilters'
import { GameCatalogItemRow } from './GameCatalogItemRow'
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

export const GameCatalog = ({
  character, preset, characterItems, suggestedSpellIds, initialCategories = [],
  classes, species, updateCharacter,
}: Props) => {
  const { m } = useI18n()
  const t = m.catalog
  const [initialLibrary] = useState(loadLibrary)
  const [library, setLibrary] = useState(initialLibrary.items)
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
  const [libraryFailed, setLibraryFailed] = useState(!initialLibrary.ok)
  const [bulkMode, setBulkMode] = useState(false)
  const [pending, setPending] = useState<GameItemDefinition[]>([])

  const catalog = useMemo(
    () => buildCatalog(character, preset, characterItems, library),
    [character, preset, characterItems, library],
  )
  const byItem = useMemo(() => new Map(catalog.map((entry) => [entry.definition, entry])), [catalog])
  const inCategory = useMemo(
    () => catalog.map((entry) => entry.definition)
      .filter((item) => !categories.length || categories.includes(item.category)),
    [catalog, categories],
  )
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
    const key = `${item.category}:${item.id}`
    const entry = byItem.get(item)!
    const pendingItem = pending.some((entry) => entry.id === item.id && entry.category === item.category)
    return (
      <GameCatalogItemRow
        key={key}
        item={item}
        character={character}
        messages={t}
        recoveryEvents={preset.recoveryEvents}
        reason={reason}
        isOnCharacter={entry.onCharacter}
        removable={entry.removable}
        pending={pendingItem}
        bulkMode={bulkMode}
        freeSelection={freeSelection}
        spellPicker={spellPicker}
        deleting={deleting === key}
        removing={removing === key}
        onEdit={() => setEditing({ item, onCharacter: entry.onCharacter })}
        onDelete={() => {
          if (deleting !== key) return setDeleting(key)
          if (!deleteFromLibrary(item.id)) {
            setLibraryFailed(true)
            return
          }
          setPending((current) => current.filter((entry) => entry.id !== item.id || entry.category !== item.category))
          updateCharacter((current) => removeFromCharacter(current, item))
          setLibraryFailed(false)
          setLibrary(listLibrary())
          setDeleting(null)
        }}
        onRemove={() => {
          if (item.category === 'spell' && removing !== key) return setRemoving(key)
          if (item.source.kind === 'custom' && !library.some((entry) => entry.id === item.id) && !keepInLibrary(item)) return
          updateCharacter((current) => removeFromCharacter(current, item))
          setRemoving(null)
        }}
        onToggleSelection={() => {
          setPending((current) => pendingItem
            ? current.filter((entry) => entry.id !== item.id || entry.category !== item.category)
            : [...current, item])
        }}
        onAdd={() => updateCharacter((current) => addToCharacter(current, item))}
      />
    )
  }

  if (editing) {
    const { item, onCharacter } = editing
    return (
      <>
      {libraryFailed && <p role="alert">{t.libraryFailed}</p>}
      <ElementForm item={item} initialCategory={categories[0] ?? 'ability'} recoveryEvents={preset.recoveryEvents}
        resourceNames={characterResources(character).map((resource) => resource.name)}
        classes={classOptions} species={raceOptions}
        onCancel={() => setEditing(null)}
        onSave={(edited) => {
          const saved = { ...edited, updatedAt: Date.now() }
          if ((!item || !onCharacter) && !keepInLibrary(saved)) return
          if (!item && bulkMode) setPending((current) => [...current, saved])
          else if (onCharacter) updateCharacter((current) => current.spells.some((spell) => spell.spellId === saved.id)
            ? saveCharacterSpell(current, saved) : saveCustomElement(current, saved))
          setPending((current) => current.map((entry) => entry.id === saved.id ? saved : entry))
          setEditing(null)
        }} />
      </>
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
      <GameCatalogFilters
        character={character}
        preset={preset}
        messages={t}
        levelLabel={m.level}
        cantripsLabel={m.cantrips}
        spellLevelLabel={m.spellLevel}
        currentClassName={currentClassName}
        currentRaceName={currentRaceName}
        categories={categories}
        onCategoriesChange={setCategories}
        spellPicker={spellPicker}
        canSuggest={canSuggest}
        suggestedOnly={suggestedOnly}
        onSuggestedOnlyChange={setSuggestedOnly}
        search={search}
        onSearchChange={setSearch}
        classFilter={classFilter}
        onClassFilterChange={setClassFilter}
        raceFilter={raceFilter}
        onRaceFilterChange={setRaceFilter}
        typeFilter={type}
        onTypeFilterChange={setType}
        sourceKind={sourceKind}
        onSourceKindChange={setSourceKind}
        levelFilter={levelFilter}
        onLevelFilterChange={setLevelFilter}
        types={types}
        levels={levels}
        classOptions={classOptions}
        raceOptions={raceOptions}
        activeFilters={activeFilters}
        freeSelection={freeSelection}
        onFreeSelectionChange={setFreeSelection}
        onContentPresetChange={(value) => {
          const off = value === 'none'
          updateCharacter((current) => ({ ...current, contentPreset: off ? 'none' : undefined }))
        }}
      />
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
