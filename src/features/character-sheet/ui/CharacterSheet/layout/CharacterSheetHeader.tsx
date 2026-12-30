import { characterPhoto, createFreeCharacterData, type CharacterRecord, type ItemBonuses } from '../../../domain/character'
import { equipmentBonusSources, freeStatBreakdown } from '../../../domain/equipmentStats'
import { hasConfiguredHp, profileLabel } from '../../../domain/characterProfile'
import type { SaveStatus } from '../../../hooks/useCharacterSheet'
import type { ClassDefinition, SpeciesDefinition } from '../../../compendium'
import { useI18n } from '../../../i18n/useI18n'
import { formatSigned } from '../../CharacterCreator/creatorModel'
import { SettingsButton } from '../../Settings/SettingsButton'
import { SheetSaveStatus } from '../SheetSaveStatus'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'

type CharacterSheetHeaderProps = {
  character: CharacterRecord
  cls?: ClassDefinition
  species?: SpeciesDefinition
  computedAc?: number | null
  computedSpeed?: number | null
  saveStatus: SaveStatus
  saveError: string | null
  onBack: () => void
  onRest: () => void
  onRetrySave: () => void
  onAdjustHp: (delta: number) => void
  onOpenEditor: (selection: SheetEditorSelection) => void
}

export const CharacterSheetHeader = ({
  character,
  cls,
  species,
  computedAc,
  computedSpeed,
  saveStatus,
  saveError,
  onBack,
  onRest,
  onRetrySave,
  onAdjustHp,
  onOpenEditor,
}: CharacterSheetHeaderProps) => {
  const { m } = useI18n()
  const subclass = profileLabel(character, 'subclassId')
  const hpConfigured = hasConfiguredHp(character)
  const photo = characterPhoto(character)
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const sources = free ? equipmentBonusSources(character) : []

  const freeMetric = (base: number | null, key: keyof ItemBonuses, signed = false) => {
    const { total, assigned } = freeStatBreakdown(base, sources, key)
    return !assigned ? '—' : signed ? formatSigned(total) : String(total)
  }

  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0
  const hpTone = !hpConfigured || hpShare > 0.5 ? '' : hpShare > 0.25 ? ' is-hurt' : ' is-critical'

  const renderHpButton = (delta: number) => (
    <button
      type="button"
      className={`short-hp-btn${delta < 0 ? ' is-damage' : ' is-heal'}`}
      aria-label={delta < 0 ? m.hpDecrease(Math.abs(delta)) : m.hpIncrease(delta)}
      onClick={() => onAdjustHp(delta)}
    >
      {delta < 0 ? '−' : '+'}
      {Math.abs(delta)}
    </button>
  )

  return (
    <header className="short-hud" aria-label="Character summary">
      <div className="short-top">
        <button type="button" className="short-icon-btn" aria-label={m.back} onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="short-avatar" aria-hidden="true">
          {photo ? <img src={photo} alt="" /> : character.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="short-identity-meta">
          <h1 className="short-name">{character.name}</h1>
          <button
            type="button"
            className="short-sub short-progress-btn"
            aria-label={m.levelAndXp}
            onClick={() => onOpenEditor({ kind: 'progress' })}
          >
            {m.levelLine(character.level, free
              ? [profileLabel(character, 'speciesId'), profileLabel(character, 'classId'), subclass].filter(Boolean).join(' ')
              : `${species?.name ?? character.speciesId} ${cls?.name ?? character.classId}${subclass ? `, ${subclass}` : ''}`)}
            {free ? ` · ${m.free}` : ''} · {character.experience.toLocaleString()} {m.xp}
          </button>
        </div>
        <SettingsButton className="short-icon-btn" />
        <button type="button" className="short-icon-btn" aria-label={m.editCharacter} onClick={() => onOpenEditor({ kind: 'profile' })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>
        </button>
        <button type="button" className="short-text-btn" onClick={onRest}>{m.rest}</button>
      </div>

      <div className="short-hp" role="group" aria-label={m.hpGroup}>
        {renderHpButton(-5)}
        {renderHpButton(-1)}
        <div className={`short-hp-bar${hpTone}`}>
          <span className="short-hp-fill" style={{ transform: `scaleX(${hpShare})` }} aria-hidden="true" />
          <span className="short-hp-value">
            <button type="button" className="short-stat-button" aria-label={m.editHp} onClick={() => onOpenEditor({ kind: 'hp' })}>
              <strong>{hpConfigured ? character.currentHp : '—'}</strong>{hpConfigured && ' / ' + character.maxHp}
            </button>
            {character.tempHp > 0 && <span className="short-hp-temp"> +{character.tempHp} temp</span>}
          </span>
        </div>
        {renderHpButton(1)}
        {renderHpButton(5)}
      </div>

      <dl className="short-stats">
        <div>
          <dt><svg className="short-stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /></svg>{m.ac}</dt>
          <dd>
            <button type="button" className="short-stat-button" aria-label={`${m.armorClass}: ${free ? freeMetric(character.armorClassOverride, 'ac') : computedAc ?? '—'}`}
              onClick={() => onOpenEditor({ kind: 'combat', field: 'armorClassOverride' })}>
              {free ? freeMetric(character.armorClassOverride, 'ac') : computedAc ?? '—'}
            </button>
          </dd>
        </div>
        <div>
          <dt><svg className="short-stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></svg>{m.speed}</dt>
          <dd>
            <button type="button" className="short-stat-button" aria-label={`${m.speedStat}: ${free ? freeMetric(character.speedOverride, 'speed') : computedSpeed == null ? '—' : m.feet(computedSpeed)}`}
              onClick={() => onOpenEditor({ kind: 'combat', field: 'speedOverride' })}>
              {free ? freeMetric(character.speedOverride, 'speed') : computedSpeed == null ? '—' : m.feet(computedSpeed)}
            </button>
          </dd>
        </div>
        <SheetSaveStatus status={saveStatus} error={saveError} onSave={onRetrySave} />
      </dl>
    </header>
  )
}
