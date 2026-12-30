import { GAME_ITEM_CATEGORIES, type GameItemCategory, type GameItemDefinition, type GameEntityOption, type GameRulesPreset } from '../../../domain/gameContent'
import type { CharacterRecord } from '../../../domain/character'
import type { CatalogMessages } from '../../../i18n/messages'
import { FreeField } from '../editors/FreeField'

type GameCatalogFiltersProps = {
  character: CharacterRecord
  preset: GameRulesPreset
  messages: CatalogMessages
  levelLabel: string
  cantripsLabel: string
  spellLevelLabel: (level: number) => string
  categories: readonly GameItemCategory[]
  onCategoriesChange: (categories: GameItemCategory[]) => void
  spellPicker: boolean
  canSuggest: boolean
  suggestedOnly: boolean
  onSuggestedOnlyChange: (enabled: boolean) => void
  search: string
  onSearchChange: (search: string) => void
  classFilter: string
  onClassFilterChange: (value: string) => void
  raceFilter: string
  onRaceFilterChange: (value: string) => void
  typeFilter: string
  onTypeFilterChange: (value: string) => void
  sourceKind: GameItemDefinition['source']['kind'] | ''
  onSourceKindChange: (value: GameItemDefinition['source']['kind'] | '') => void
  levelFilter: string
  onLevelFilterChange: (value: string) => void
  types: string[]
  levels: number[]
  classOptions: readonly GameEntityOption[]
  raceOptions: readonly GameEntityOption[]
  currentClassName: string
  currentRaceName: string
  activeFilters: number
  freeSelection: boolean
  onFreeSelectionChange: (free: boolean) => void
  onContentPresetChange: (preset: string) => void
}

export const GameCatalogFilters = ({
  character,
  preset,
  messages: t,
  levelLabel,
  cantripsLabel,
  spellLevelLabel,
  categories,
  onCategoriesChange,
  spellPicker,
  canSuggest,
  suggestedOnly,
  onSuggestedOnlyChange,
  search,
  onSearchChange,
  classFilter,
  onClassFilterChange,
  raceFilter,
  onRaceFilterChange,
  typeFilter,
  onTypeFilterChange,
  sourceKind,
  onSourceKindChange,
  levelFilter,
  onLevelFilterChange,
  types,
  levels,
  classOptions,
  raceOptions,
  currentClassName,
  currentRaceName,
  activeFilters,
  freeSelection,
  onFreeSelectionChange,
  onContentPresetChange,
}: GameCatalogFiltersProps) => (
  <>
    {spellPicker && categories.includes('spell') && (
      <div className="catalog-spell-levels" role="group" aria-label={t.spellLevelFilters}>
        <button type="button" aria-pressed={levelFilter === ''} onClick={() => onLevelFilterChange('')}>{t.all}</button>
        {levels.includes(0) && (
          <button type="button" aria-pressed={levelFilter === '0'} onClick={() => onLevelFilterChange('0')}>
            {cantripsLabel}
          </button>
        )}
        {[1, 2].filter((level) => levels.includes(level)).map((level) => (
          <button key={level} type="button" aria-pressed={levelFilter === String(level)}
            onClick={() => onLevelFilterChange(String(level))}>
            {spellLevelLabel(level)}
          </button>
        ))}
        {levels.some((level) => level >= 3) && (
          <button type="button" aria-pressed={levelFilter === '3+'} onClick={() => onLevelFilterChange('3+')}>
            3+
          </button>
        )}
      </div>
    )}

    {!spellPicker && (
      <FreeField label={t.search} className="catalog-search">
        <input type="search" value={search} placeholder={t.search}
          onChange={(event) => onSearchChange(event.target.value)} />
      </FreeField>
    )}

    <details className="catalog-filter-panel">
      <summary>{t.filters}{activeFilters > 0 && <span>{t.filterCount(activeFilters)}</span>}</summary>
      <div className="catalog-filter-content">
        {spellPicker && (
          <FreeField label={t.search} className="catalog-search">
            <input type="search" value={search} placeholder={t.search}
              onChange={(event) => onSearchChange(event.target.value)} />
          </FreeField>
        )}
        <div className="catalog-filters" role="group" aria-label={t.kind}>
          {(['', ...GAME_ITEM_CATEGORIES] as const).map((value) => (
            <button key={value} type="button" className="catalog-filter"
              aria-pressed={value ? categories.includes(value) : !categories.length}
              onClick={() => {
                onCategoriesChange(value ? [value] : [])
                onLevelFilterChange('')
              }}>
              {value ? t.categories[value] : t.all}
            </button>
          ))}
        </div>
        {canSuggest && (
          <label className="free-actions">
            <input type="checkbox" checked={suggestedOnly}
              onChange={(event) => onSuggestedOnlyChange(event.target.checked)} />
            {t.suggestedOnly}
          </label>
        )}
        <div className="catalog-pair">
          <FreeField label={t.class}>
            <select value={classFilter} onChange={(event) => {
              onClassFilterChange(event.target.value)
              if (event.target.value) onSuggestedOnlyChange(false)
            }}>
              <option value="">{t.allClasses}</option>
              {classOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              {character.classId && !classOptions.some((entry) => entry.id === character.classId) && (
                <option value={character.classId}>{currentClassName}</option>
              )}
            </select>
          </FreeField>
          <FreeField label={t.race}>
            <select value={raceFilter} onChange={(event) => onRaceFilterChange(event.target.value)}>
              <option value="">{t.allRaces}</option>
              {raceOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              {character.speciesId && !raceOptions.some((entry) => entry.id === character.speciesId) && (
                <option value={character.speciesId}>{currentRaceName}</option>
              )}
            </select>
          </FreeField>
          <FreeField label={t.type}>
            <select value={types.includes(typeFilter) ? typeFilter : ''}
              onChange={(event) => onTypeFilterChange(event.target.value)}>
              <option value="">{t.all}</option>
              {types.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </FreeField>
          <FreeField label={t.source}>
            <select value={sourceKind}
              onChange={(event) => onSourceKindChange(event.target.value as typeof sourceKind)}>
              <option value="">{t.all}</option>
              <option value="preset">{t.presetContent}</option>
              <option value="custom">{t.myContent}</option>
            </select>
          </FreeField>
          {levels.length > 0 && (
            <FreeField label={levelLabel}>
              <select value={levels.includes(Number(levelFilter)) ? levelFilter : ''}
                onChange={(event) => onLevelFilterChange(event.target.value)}>
                <option value="">{t.all}</option>
                {levels.map((level) => <option key={level} value={level}>{spellLevelLabel(level)}</option>)}
              </select>
            </FreeField>
          )}
        </div>
        <div className="catalog-settings">
          {character.ruleset === 'free' && (
            <FreeField label={t.readyContent}>
              <select value={character.contentPreset ?? ''}
                onChange={(event) => onContentPresetChange(event.target.value)}>
                <option value="">{preset.name}</option>
                <option value="none">{t.noReadyContent}</option>
              </select>
            </FreeField>
          )}
          <label className="free-actions">
            <input type="checkbox" checked={freeSelection}
              onChange={(event) => onFreeSelectionChange(event.target.checked)} />
            {t.freeMode}
          </label>
          <p className="catalog-free-note">{t.freeModeHint}</p>
        </div>
      </div>
    </details>
  </>
)
