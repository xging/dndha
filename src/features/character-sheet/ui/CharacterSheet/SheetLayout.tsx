import type { SaveStatus } from '../../hooks/useCharacterSheet'
import { SheetSaveStatus } from './SheetSaveStatus'
import { AbilityScore } from './AbilityScore'
import { useRef, useState } from 'react'
import {
  getSpell,
  type ClassDefinition,
  type SpeciesDefinition,
} from '../../compendium'
import {
  ABILITY_IDS,
  createFreeCharacterData,
  characterPhoto,
  type AbilityId,
  type CharacterRecord,
  type ItemBonuses,
} from '../../domain/character'
import { equipmentBonusSources, freeStatBreakdown } from '../../domain/equipmentStats'
import { hasConfiguredHp, isAbilityAssigned, profileLabel } from '../../domain/characterProfile'
import {
  abilityModifier,
} from '../../rules/engine'
import { CHARACTER_PHOTO_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'
import { formatSigned } from '../CharacterCreator/creatorModel'
import { EquipmentBar, EquipmentDoll } from '../Equipment/EquipmentDoll'
import type { EquipmentController } from '../Equipment/useEquipment'
import type { CustomItemInput } from '../Inventory/customItem'
import { InventoryGrid } from '../Inventory/InventoryGrid'
import { ShortTabIcon } from '../Inventory/RpgIcons'
import type { SheetEditorSelection } from './SheetEditorSelection'
import { useI18n } from '../../i18n/useI18n'
import { SettingsButton } from '../Settings/SettingsButton'
import { SpellTab } from './SpellTab'
import { SkillsTab } from './SkillsTab'
import './SheetLayout.css'

type EffectTone = 'harm' | 'boon' | 'warn' | 'focus' | 'neutral'

const EFFECT_TONES: [RegExp, EffectTone][] = [
  [/fire|burn|poison|bleed|acid|necrotic|curse|frighten|disease/i, 'harm'],
  [/bless|haste|regen|protect|shield|heroism|inspir|bardic|rage|invisible/i, 'boon'],
  [/stun|paralyz|prone|restrain|blind|deaf|charm|grapple|incapacit|unconscious|slow/i, 'warn'],
]

const effectTone = (effect: string): EffectTone => {
  return EFFECT_TONES.find(([pattern]) => pattern.test(effect))?.[1] ?? 'neutral'
}

const EFFECT_PATHS: Record<EffectTone, string> = {
  harm: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z',
  boon: 'M12 3l2.5 5.5 5.5.8-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z',
  warn: 'M12 4l9 16H3zM12 10v4m0 3v.01',
  focus: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  neutral: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
}

const EffectGlyph = ({ tone }: { tone: EffectTone }) => {
  return <svg className="short-chip-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={EFFECT_PATHS[tone]} /></svg>
}

export const DEFAULT_FULL_BODY_IMAGE = '/assets/character-sheet/default-silhouette.webp'

type SheetTab = 'character' | 'spells' | 'skills' | 'inventory'

export type SheetLayoutProps = {
  character: CharacterRecord
  abilities?: Record<AbilityId, number>
  computedAc?: number | null
  computedSpeed?: number | null
  saveStatus: SaveStatus
  saveError: string | null
  inventoryError: string | null
  equipment: EquipmentController
  onBack: () => void
  onRest: () => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  cls?: ClassDefinition
  species?: SpeciesDefinition
  showCampaign: boolean
  onRetrySave: () => void
  onAdjustHp: (delta: number) => void
  onOpenEditor: (selection: SheetEditorSelection) => void
  savingThrowItemBonus?: number
  onAdjustFreeResource?: (resourceId: string, delta: number) => void
  onSetPhoto: (dataUrl: string | null) => void
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: CustomItemInput) => void
  onEditCustomItem: (itemId: string, updates: CustomItemInput) => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onMoveOrStackItem: (itemId: string, targetSlot: number) => void
  onAdjustCapacity: (delta: number) => void
  onSetCurrency: (coin: keyof CharacterRecord['currency'], raw: string) => void
  onConsumeItem: (itemId: string) => void
  onRemoveItem: (itemId: string) => void
}

export const SheetLayout = ({
  character,
  abilities = character.abilities,
  computedAc,
  computedSpeed,
  saveStatus,
  saveError,
  inventoryError,
  equipment,
  onBack,
  onRest, updateCharacter, cls, species, showCampaign,
  onRetrySave,
  onAdjustHp,
  onOpenEditor,
  savingThrowItemBonus,
  onAdjustFreeResource,
  onSetPhoto,
  onAddCatalogItem,
  onAddCustomItem,
  onEditCustomItem,
  onAdjustQuantity,
  onMoveOrStackItem,
  onAdjustCapacity,
  onSetCurrency,
  onConsumeItem,
  onRemoveItem,
}: SheetLayoutProps) => {
  const { m } = useI18n()
  const [activeTab, setActiveTab] = useState<SheetTab>('character')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const subclass = profileLabel(character, 'subclassId')
  const hpConfigured = hasConfiguredHp(character)
  const photo = characterPhoto(character)
  const photoLabel = photo ? m.portrait(character.name) : m.silhouette
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const sources = free ? equipmentBonusSources(character) : []
  const freeMetric = (base: number | null, key: keyof ItemBonuses, signed = false) => {
    const { items, total, assigned } = freeStatBreakdown(base, sources, key)
    return {
      total, items,
      display: !assigned ? '—' : signed ? formatSigned(total) : String(total),
    }
  }
  const metricButton = (label: string, value: string | number, selection: SheetEditorSelection) => (
    <button type="button" className="short-stat-button" aria-label={label + ": " + value}
      onClick={() => onOpenEditor(selection)}>{value}</button>
  )
  const elementSpells = (character.elements ?? [])
    .filter(({ definition }) => definition.category === 'spell').map(({ definition }) => definition)
  const concentrationSpells = [
    ...character.spells.map(spell => ({
      id: spell.spellId, name: spell.definition?.name ?? spell.custom?.name ?? getSpell(spell.spellId)?.name ?? spell.spellId,
    })),
    ...elementSpells,
  ]
  const concentrating = concentrationSpells.find(spell => spell.id === character.concentrationSpellId)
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

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || photoBusy) return
    setPhotoBusy(true)
    setImageError(null)
    try {
      onSetPhoto(await readImageAsWebp(file, CHARACTER_PHOTO_MAX_SIDE))
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not read this image.')
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <div className="character-layout">
      <header className="short-hud" aria-label="Character summary">
        <div className="short-top">
          <button
            type="button"
            className="short-icon-btn"
            aria-label={m.back}
            onClick={onBack}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <span className="short-avatar" aria-hidden="true">
            {photo ? (
              <img src={photo} alt="" />
            ) : (
              character.name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <div className="short-identity-meta">
            <h1 className="short-name">{character.name}</h1>
            <button type="button" className="short-sub short-progress-btn" aria-label={m.levelAndXp}
              onClick={() => onOpenEditor({ kind: 'progress' })}>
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
            <span
              className="short-hp-fill"
              style={{ transform: `scaleX(${hpShare})` }}
              aria-hidden="true"
            />
            <span className="short-hp-value">
              <button type="button" className="short-stat-button" aria-label={m.editHp}
                onClick={() => onOpenEditor({ kind: 'hp' })}>
                <strong>{hpConfigured ? character.currentHp : '—'}</strong>{hpConfigured && ' / ' + character.maxHp}
              </button>
              {character.tempHp > 0 && (
                <span className="short-hp-temp"> +{character.tempHp} temp</span>
              )}
            </span>
          </div>
          {renderHpButton(1)}
          {renderHpButton(5)}
        </div>

        <dl className="short-stats">
          <div>
            <dt><svg className="short-stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /></svg>{m.ac}</dt>
            <dd>{metricButton(m.armorClass, free ? freeMetric(character.armorClassOverride, 'ac').display : computedAc ?? '—', { kind: 'combat', field: 'armorClassOverride' })}</dd>
          </div>
          <div>
            <dt><svg className="short-stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></svg>{m.speed}</dt>
            <dd>{metricButton(m.speedStat, free ? freeMetric(character.speedOverride, 'speed').display : computedSpeed == null ? '—' : m.feet(computedSpeed), { kind: 'combat', field: 'speedOverride' })}</dd>
          </div>
          <SheetSaveStatus status={saveStatus} error={saveError} onSave={onRetrySave} />
        </dl>
      </header>

      <div className="short-body" key={activeTab}>
      {activeTab === 'character' && (
        <section className="short-character-tab" aria-label="Character overview">
          {showCampaign && character.campaignName && <small>{m.campaign(character.campaignName, character.campaignVersion ? ' v' + character.campaignVersion : '')}</small>}
          <button type="button" className="sheet-effects" onClick={() => onOpenEditor({ kind: 'effects' })}>
            <span className="short-effects-label">{m.effects}</span>
            {(character.activeEffects ?? []).map(effect => (
              <span key={effect} className={`short-chip is-${effectTone(effect)}`}>
                <EffectGlyph tone={effectTone(effect)} />{effect}
              </span>
            ))}
            {concentrating && (
              <span className="short-chip is-focus"><EffectGlyph tone="focus" />{concentrating.name}</span>
            )}
          </button>
          <EquipmentBar equipment={equipment} showExtras />
          <EquipmentDoll
            equipment={equipment}
            figure={
              <img
                src={photo || DEFAULT_FULL_BODY_IMAGE}
                alt={photoLabel}
                className="equip-figure"
              />
            }
            controls={
              <>
                <button type="button" className="short-icon-btn" aria-label={m.editNotes} title={m.editNotes}
                  onClick={() => onOpenEditor({ kind: 'notes' })}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6zM9 9h6m-6 4h6" /></svg>
                </button>
                <input
                  disabled={photoBusy}
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={m.photoFile}
                  className="short-file-input"
                  onChange={(event) => void handlePhotoUpload(event)}
                />
                {photo && (
                  <button
                    type="button"
                    className="short-icon-btn"
                    disabled={photoBusy}
                    aria-label={m.removePhoto}
                    title={m.removePhoto}
                    onClick={() => onSetPhoto(null)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  className="short-icon-btn"
                  disabled={photoBusy}
                  aria-label={photo ? m.replacePhoto : m.uploadPhoto}
                  title={photo ? m.replacePhoto : m.uploadPhoto}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 8h4l2-3h4l2 3h4v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </button>
              </>
            }
          />
          {imageError && (
            <p className="short-stage-error" role="alert">
              {imageError}
            </p>
          )}

          <div className="short-abilities-strip" aria-label={m.abilities}>
            {ABILITY_IDS.map((ability) => {
              const assigned = isAbilityAssigned(character, ability)
              const adjusted = free && assigned ? freeMetric(character.abilities[ability], ability) : null
              const score = adjusted?.total ?? abilities[ability]
              const mod = free ? free.abilityModifiers[ability] : assigned ? abilityModifier(score) : undefined
              return (
                <button
                  key={ability}
                  type="button"
                  className="short-ability-pill"
                  onClick={() => onOpenEditor({ kind: 'ability', ability })}
                  title={adjusted?.items.map(({ name, value }) => `${formatSigned(value)} ${name}`).join(', ') || undefined}
                >
                  <strong className="short-ability-mod">{mod === undefined ? '—' : formatSigned(mod)}</strong>
                  <span className="short-ability-code">
                    {ability.toUpperCase()} <AbilityScore className="short-ability-score" character={character} ability={ability} score={score} />
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {activeTab === 'spells' && <SpellTab character={character} characterClass={cls} species={species}
        updateCharacter={updateCharacter} onOpenEditor={onOpenEditor} />}

      {activeTab === 'skills' && <SkillsTab character={character} abilities={abilities} characterClass={cls} species={species}
        savingThrowItemBonus={savingThrowItemBonus} updateCharacter={updateCharacter} onOpenEditor={onOpenEditor}
        onAdjustFreeResource={onAdjustFreeResource} />}

      {activeTab === 'inventory' && <section className="short-panel" aria-label={m.inventory}>
        <InventoryGrid character={character} inventoryError={inventoryError} equipment={equipment}
          onAddCatalogItem={onAddCatalogItem} onAddCustomItem={onAddCustomItem}
          onEditCustomItem={onEditCustomItem} onAdjustQuantity={onAdjustQuantity}
          onMoveOrStackItem={onMoveOrStackItem} onAdjustCapacity={onAdjustCapacity}
          onSetCurrency={onSetCurrency} onConsumeItem={onConsumeItem} onRemoveItem={onRemoveItem} />
      </section>}
      </div>

      <div className="short-tabs" role="tablist" aria-label={m.sections}>
        {(
          [
            ['character', m.character],
            ['spells', m.spells],
            ['skills', m.skills],
            ['inventory', m.inventory],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`short-tab-btn${activeTab === id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <ShortTabIcon tab={id} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
