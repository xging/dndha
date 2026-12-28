import type { SaveStatus } from '../../hooks/useCharacterSheet'
import { SheetSaveStatus } from '../CharacterSheet/SheetSaveStatus'
import { AbilityScore } from '../CharacterSheet/AbilityScore'
import { useRef, useState } from 'react'
import {
  getClass,
  getSpecies,
  SKILLS,
} from '../../compendium'
import { groupCharacterSpells } from '../../compendium/spells'
import {
  ABILITY_IDS,
  createFreeCharacterData,
  type AbilityId,
  type CharacterRecord,
  type ItemBonuses,
} from '../../domain/character'
import { equipmentBonusSources, freeStatBonuses } from '../../domain/equipmentStats'
import { characterResources, hasConfiguredHp, hasSavingThrowProficiency, isAbilityAssigned, isSkillRecorded, profileLabel } from '../../domain/characterProfile'
import {
  abilityModifier,
  skillBonus,
  savingThrowBonus,
} from '../../rules/engine'
import { FULL_BODY_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import type { InfoPanelContent } from '../InfoPanel/InfoPanel'
import { EquipmentBar, EquipmentDoll } from '../Equipment/EquipmentDoll'
import type { EquipmentController } from '../Equipment/useEquipment'
import type { CustomItemInput } from '../Inventory/customItem'
import { InventoryGrid } from '../Inventory/InventoryGrid'
import { ShortTabIcon } from '../Inventory/RpgIcons'
import type { FreeSheetSelection } from '../CharacterSheet/FreeSheetPanel'
import './CharacterShortView.css'

export const DEFAULT_FULL_BODY_IMAGE = '/assets/character-sheet/default-silhouette.webp'

type ShortTab = 'character' | 'spells' | 'skills' | 'inventory'

export type CharacterShortViewProps = {
  character: CharacterRecord
  abilities?: Record<AbilityId, number>
  computedAc?: number | null
  computedInitiative?: number | null
  computedSpeed?: number | null
  canCastSpells?: boolean
  spellSaveDC?: number | null
  spellAttack?: number | null
  spellAbility?: AbilityId
  spellSlots?: number[]
  saveStatus: SaveStatus
  saveError: string | null
  inventoryError: string | null
  equipment: EquipmentController
  onBack: () => void
  onSwitchToFullView: () => void
  onRetrySave: () => void
  onAdjustHp: (delta: number) => void
  onOpenEditor: (selection: FreeSheetSelection) => void
  savingThrowItemBonus?: number
  onOpenInfo: (info: InfoPanelContent) => void
  onAdjustFreeResource?: (resourceId: string, delta: number) => void
  onAdjustFeatureUses: (featureId: string, delta: number) => void
  onToggleSpellPrepared?: (spellId: string) => void
  onAdjustSpellSlot?: (levelIndex: number, delta: number) => void
  onSetFullBodyImage: (dataUrl: string | null) => void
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

export function CharacterShortView({
  character,
  abilities = character.abilities,
  computedAc,
  computedInitiative,
  computedSpeed,
  canCastSpells,
  spellSaveDC,
  spellAttack,
  spellAbility,
  spellSlots = [],
  saveStatus,
  saveError,
  inventoryError,
  equipment,
  onBack,
  onSwitchToFullView,
  onRetrySave,
  onAdjustHp,
  onOpenEditor,
  savingThrowItemBonus,
  onOpenInfo,
  onAdjustFreeResource,
  onAdjustFeatureUses,
  onToggleSpellPrepared,
  onAdjustSpellSlot,
  onSetFullBodyImage,
  onAddCatalogItem,
  onAddCustomItem,
  onEditCustomItem,
  onAdjustQuantity,
  onMoveOrStackItem,
  onAdjustCapacity,
  onSetCurrency,
  onConsumeItem,
  onRemoveItem,
}: CharacterShortViewProps) {
  const [activeTab, setActiveTab] = useState<ShortTab>('character')
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const species = getSpecies(character.speciesId)
  const cls = getClass(character.classId)
  const subclass = profileLabel(character, 'subclassId')
  const resources = characterResources(character)
  const hpConfigured = hasConfiguredHp(character)
  const characterArt = character.fullBodyImageDataUrl || character.portraitDataUrl
  const characterArtLabel = character.fullBodyImageDataUrl
    ? `${character.name} full-body portrait`
    : character.portraitDataUrl ? `${character.name} portrait` : 'Default character silhouette'
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const sources = free ? equipmentBonusSources(character) : []
  const freeMetric = (base: number | null, key: keyof ItemBonuses, signed = false) => {
    const items = freeStatBonuses(sources, key)
    const total = (base ?? 0) + items.reduce((sum, item) => sum + item.value, 0)
    return {
      total, items,
      display: base === null && items.length === 0 ? '—' : signed ? formatSigned(total) : String(total),
    }
  }
  const metricButton = (label: string, value: string | number, selection: FreeSheetSelection) => (
    <button type="button" className="short-stat-button" aria-label={label + ": " + value}
      onClick={() => onOpenEditor(selection)}>{value}</button>
  )
  const spellGroups = groupCharacterSpells(character.spells)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  const hpTone = !hpConfigured || hpShare > 0.5 ? '' : hpShare > 0.25 ? ' is-hurt' : ' is-critical'

  const renderHpButton = (delta: number) => (
    <button
      type="button"
      className={`short-hp-btn${delta < 0 ? ' is-damage' : ' is-heal'}`}
      aria-label={`${delta < 0 ? 'Decrease' : 'Increase'} HP by ${Math.abs(delta)}`}
      onClick={() => onAdjustHp(delta)}
    >
      {delta < 0 ? '−' : '+'}
      {Math.abs(delta)}
    </button>
  )

  const handleFullBodyUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImageError(null)
    try {
      onSetFullBodyImage(await readImageAsWebp(file, FULL_BODY_MAX_SIDE))
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not read this image.')
    }
  }

  return (
    <div className="short-view">
      <header className="short-hud" aria-label="Character summary">
        <div className="short-top">
          <button
            type="button"
            className="short-icon-btn"
            aria-label="Back to characters"
            onClick={onBack}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <span className="short-avatar" aria-hidden="true">
            {character.portraitDataUrl ? (
              <img src={character.portraitDataUrl} alt="" />
            ) : (
              character.name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <div className="short-identity-meta">
            <h1 className="short-name">{character.name}</h1>
            <button type="button" className="short-sub short-progress-btn" aria-label="Level and experience"
              onClick={() => onOpenEditor({ kind: 'progress' })}>
              {free ? [
                `Level ${character.level}`, profileLabel(character, 'speciesId'), profileLabel(character, 'classId'),
              ].filter(Boolean).join(' ') + ' · Free' : <>
                Level {character.level} {species?.name ?? character.speciesId}{' '}
                {cls?.name ?? character.classId}
                {subclass ? `, ${subclass}` : ''}
              </>}
            </button>
          </div>
          <SheetSaveStatus status={saveStatus} error={saveError} onSave={onRetrySave} />
          <button type="button" className="short-icon-btn" aria-label="Edit character" onClick={() => onOpenEditor({ kind: 'profile' })}>✎</button>
          <button type="button" className="short-text-btn" onClick={onSwitchToFullView}>
            Full View
          </button>
        </div>

        <div className="short-hp" role="group" aria-label="Hit Points">
          {renderHpButton(-5)}
          {renderHpButton(-1)}
          <div className={`short-hp-bar${hpTone}`}>
            <span
              className="short-hp-fill"
              style={{ transform: `scaleX(${hpShare})` }}
              aria-hidden="true"
            />
            <span className="short-hp-value">
              <button type="button" className="short-stat-button" aria-label="Edit Hit Points"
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
            <dt>AC</dt>
            <dd>{metricButton('Armor Class', free ? freeMetric(character.armorClassOverride, 'ac').display : computedAc ?? '—', { kind: 'combat', field: 'armorClassOverride' })}</dd>
          </div>
          <div>
            <dt>Initiative</dt>
            <dd>{metricButton('Initiative', free ? freeMetric(character.initiativeBonusOverride, 'initiative', true).display : computedInitiative == null ? '—' : formatSigned(computedInitiative), { kind: 'combat', field: 'initiativeBonusOverride' })}</dd>
          </div>
          <div>
            <dt>Speed</dt>
            <dd>{metricButton('Speed', free ? freeMetric(character.speedOverride, 'speed').display : computedSpeed == null ? '—' : computedSpeed + ' ft', { kind: 'combat', field: 'speedOverride' })}</dd>
          </div>
        </dl>
      </header>

      <div className="short-body" key={activeTab}>
      {activeTab === 'character' && (
        <section className="short-character-tab" aria-label="Character overview">
          <EquipmentBar equipment={equipment} showExtras />
          <EquipmentDoll
            equipment={equipment}
            figure={
              <img
                src={characterArt || DEFAULT_FULL_BODY_IMAGE}
                alt={characterArtLabel}
                className="equip-figure"
              />
            }
            controls={
              <>
                <button type="button" className="short-icon-btn" aria-label="Character Photos" title="Character Photos"
                  onClick={() => onOpenEditor({ kind: 'photos' })}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="4" y="5" width="16" height="14" rx="2" />
                    <circle cx="9" cy="10" r="1.5" />
                    <path d="m5 17 4-4 3 2 4-5 3 4" />
                  </svg>
                </button>
                <button type="button" className="short-icon-btn" aria-label="Edit Notes" title="Edit Notes"
                  onClick={() => onOpenEditor({ kind: 'notes' })}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6zM9 9h6m-6 4h6" /></svg>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload full-body character image"
                  className="short-file-input"
                  onChange={(event) => void handleFullBodyUpload(event)}
                />
                {character.fullBodyImageDataUrl && (
                  <button
                    type="button"
                    className="short-icon-btn"
                    aria-label="Remove character art"
                    title="Remove character art"
                    onClick={() => onSetFullBodyImage(null)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  className="short-icon-btn"
                  aria-label={character.fullBodyImageDataUrl ? 'Replace character art' : 'Upload character art'}
                  title={character.fullBodyImageDataUrl ? 'Replace character art' : 'Upload character art'}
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

          <div className="short-abilities-strip" aria-label="Ability scores">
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

      {activeTab === 'spells' && (
        <section className="short-panel" aria-label="Spells">
          {!free && <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'spellSlots' })}>Manage Spell Slots</button>}
          <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'spells' })}>Manage Spells</button>
          {!free && !canCastSpells && spellGroups.length === 0 && !character.setup ? (
            <div className="short-empty-state">
              <p>This character does not have spellcasting.</p>
            </div>
          ) : (
            <>
              <dl className="short-stats">
                <div>
                  <dt>Save DC</dt>
                  <dd>{metricButton('Spell Save DC', free ? freeMetric(free.spellSaveDc, 'spellSaveDc').display : spellSaveDC ?? '—', { kind: 'spellStat', field: 'spellSaveDc' })}</dd>
                </div>
                <div>
                  <dt>Attack</dt>
                  <dd>{metricButton('Spell Attack Bonus', free ? freeMetric(free.spellAttack, 'spellAttack', true).display : spellAttack == null ? '—' : formatSigned(spellAttack), { kind: 'spellStat', field: 'spellAttack' })}</dd>
                </div>
                {spellAbility && (
                  <div>
                    <dt>Ability</dt>
                    <dd>{spellAbility.toUpperCase()}</dd>
                  </div>
                )}
              </dl>

              {spellSlots.some((maxSlots) => maxSlots > 0) && (
                <div className="short-slots" role="group" aria-label="Spell slots">
                  {spellSlots.map((maxSlots, levelIndex) => {
                    if (maxSlots <= 0) return null
                    const spent = character.spellSlotOverrides?.[String(levelIndex)] ?? 0
                    const remaining = Math.max(0, maxSlots - spent)
                    return (
                      <div className="short-slot-cell" key={levelIndex}>
                        <button
                          type="button"
                          className="short-slot-use"
                          aria-label={`Use ${levelIndex + 1}-level spell slot, ${remaining} of ${maxSlots} left`}
                          disabled={remaining <= 0}
                          onClick={() => onAdjustSpellSlot?.(levelIndex, 1)}
                        >
                          <span>Lvl {levelIndex + 1}</span>
                          <span className="short-pips" aria-hidden="true">
                            {Array.from({ length: Math.min(maxSlots, 12) }, (_, index) => (
                              <i key={index} className={index < remaining ? 'is-full' : ''} />
                            ))}
                            {maxSlots > 12 && <span>{remaining}/{maxSlots}</span>}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="short-slot-restore"
                          aria-label={`Restore ${levelIndex + 1}-level spell slot`}
                          disabled={spent <= 0}
                          onClick={() => onAdjustSpellSlot?.(levelIndex, -1)}
                        >
                          +
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {spellGroups.length === 0 ? (
                <div className="short-empty-state">
                  <p>No spells learned yet. Add spells in Full View.</p>
                </div>
              ) : (
                spellGroups.map(({ level, spells }) => {
                  const levelLabel = level === null ? 'Unleveled' : level === 0 ? 'Cantrips' : `Level ${level}`
                  return (
                    <div className="short-spell-group" key={level ?? 'unleveled'}>
                      <h3>{levelLabel}</h3>
                      <ul className="sheet-feature-list">
                        {spells.map(({ known, spell, catalog }) => (
                            <li className="sheet-spell-item" key={known.spellId}>
                              <button
                                type="button"
                                className="sheet-feature-main"
                                onClick={() =>
                                  onOpenInfo({
                                    title: spell.name,
                                    subtitle: [catalog?.school, level === 0 ? 'Cantrip' : levelLabel].filter(Boolean).join(' · '),
                                    description: spell.description,
                                    details: catalog ? [
                                      { label: 'Casting time', value: catalog.castingTime },
                                      { label: 'Range', value: catalog.range },
                                      { label: 'Components', value: catalog.components },
                                      { label: 'Duration', value: catalog.duration },
                                    ] : undefined,
                                  })
                                }
                              >
                                <span className="sheet-feature-name">{spell.name}</span>
                                <span className="sheet-feature-source">
                                  {known.custom ? 'Custom' : known.prepared ? 'Prepared' : 'Known'}
                                  {catalog?.concentration ? ', concentration' : ''}
                                </span>
                              </button>
                              {!free && level !== null && level > 0 && (
                                <button
                                  type="button"
                                  className="short-prepare"
                                  aria-label={`${known.prepared ? 'Unprepare' : 'Prepare'} ${spell.name}`}
                                  aria-pressed={known.prepared}
                                  onClick={() => onToggleSpellPrepared?.(known.spellId)}
                                >
                                  <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M6 12.5l4 4 8-9" />
                                  </svg>
                                </button>
                              )}
                            </li>
                        ))}
                      </ul>
                    </div>
                  )
                })
              )}
            </>
          )}
        </section>
      )}

      {activeTab === 'skills' && (
        <section className="short-panel" aria-label="Skills and features">
          <div className="short-section-block">
            <h2 className="short-sr-only">Skills</h2>
            <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'skills' })}>Manage Skills</button>
            <ul className="sheet-list">
              {SKILLS.filter((skill) => isSkillRecorded(character, skill.id)).map((skill) => {
                const record = character.skills.find((s) => s.skillId === skill.id)
                const proficiency = record?.proficiency ?? 'none'
                const manual = free?.skillBonuses[skill.id]
                const bonus = free ? manual ?? null : !isAbilityAssigned(character, skill.ability) ? null : skillBonus({
                  score: abilities[skill.ability],
                  proficiency,
                  level: character.level,
                  customBonus: record?.customBonus ?? 0,
                })
                return (
                  <li key={skill.id}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() => onOpenEditor({ kind: 'skill', id: skill.id })}
                    >
                      <span
                        className={`sheet-prof-dot${
                          proficiency === 'expertise'
                            ? ' is-expertise'
                            : proficiency === 'proficient'
                              ? ' is-filled'
                              : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="sheet-list-label">
                        {skill.name}
                      </span>
                      <strong className="sheet-list-bonus">{bonus === null ? '—' : formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="short-section-block">
            <h2 className="sheet-section-title">Saving Throws</h2>
            <ul className="sheet-list">
              {ABILITY_IDS.map((ability) => {
                const bonus = free ? freeMetric(free.savingThrows[ability] ?? null, 'savingThrows', true).display :
                  !isAbilityAssigned(character, ability) ? '—' : formatSigned(savingThrowBonus({
                    score: abilities[ability], proficient: hasSavingThrowProficiency(character, ability, cls?.savingThrows),
                    level: character.level, miscBonus: savingThrowItemBonus,
                  }))
                return (
                  <li key={ability}>
                    <button type="button" className="sheet-list-row"
                      onClick={() => onOpenEditor({ kind: 'savingThrow', ability })}>
                      <span className="sheet-list-label">{ABILITY_LABELS[ability]}</span>
                      <strong className="sheet-list-bonus">{bonus}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="short-section-block">
            <h2 className="sheet-section-title">Features &amp; Abilities</h2>
            <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'abilities' })}>Manage Abilities</button>
            {character.features.length === 0 ? (
              <p className="sheet-empty">No features recorded yet.</p>
            ) : (
              <ul className="sheet-feature-list">
                {character.features.map((feature) => (
                  <li key={feature.id} className={`sheet-feature-item${feature.maxUses !== null ? ' has-uses' : ''}`}>
                    <button
                      type="button"
                      className="sheet-feature-main"
                      onClick={() =>
                        onOpenInfo({
                          title: feature.name,
                          subtitle: `${feature.source} feature`,
                          description: feature.description || 'No description provided.',
                          details:
                            feature.maxUses !== null
                              ? [
                                  {
                                    label: 'Uses',
                                    value: `${feature.usesRemaining ?? feature.maxUses} / ${feature.maxUses}`,
                                  },
                                  { label: 'Recharge', value: feature.recharge ?? 'Manual' },
                                ]
                              : undefined,
                        })
                      }
                    >
                      <span className="sheet-feature-name">{feature.name}</span>
                      <span className="sheet-feature-source">{feature.source}</span>
                    </button>

                    {feature.maxUses !== null && (
                      <div className="sheet-feature-uses">
                        <button
                          type="button"
                          className="sheet-chip-btn"
                          aria-label={`Use ${feature.name}`}
                          disabled={(feature.usesRemaining ?? feature.maxUses) <= 0}
                          onClick={() => onAdjustFeatureUses(feature.id, -1)}
                        >
                          −
                        </button>
                        <span>
                          {feature.usesRemaining ?? feature.maxUses}/{feature.maxUses}
                        </span>
                        <button
                          type="button"
                          className="sheet-chip-btn"
                          aria-label={`Restore ${feature.name}`}
                          disabled={(feature.usesRemaining ?? feature.maxUses) >= feature.maxUses}
                          onClick={() => onAdjustFeatureUses(feature.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(
            <div className="short-section-block">
              <h2 className="sheet-section-title">Resources</h2>
              <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'resources' })}>Manage Resources</button>
              <ul className="sheet-feature-list">
                {resources.map((resource) => (
                  <li key={resource.id} className="sheet-feature-item has-uses">
                    <span className="sheet-feature-name">{resource.name}</span>
                    <div className="sheet-feature-uses">
                      <button type="button" className="sheet-chip-btn" disabled={resource.current === 0}
                        aria-label={`Decrease ${resource.name}`} onClick={() => onAdjustFreeResource?.(resource.id, -1)}>−</button>
                      <span>{resource.current}/{resource.max}</span>
                      <button type="button" className="sheet-chip-btn" disabled={resource.current === resource.max}
                        aria-label={`Increase ${resource.name}`} onClick={() => onAdjustFreeResource?.(resource.id, 1)}>+</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {activeTab === 'inventory' && (
        <section className="short-panel" aria-label="Inventory">
          <InventoryGrid
            character={character}
            inventoryError={inventoryError}
            equipment={equipment}
            onAddCatalogItem={onAddCatalogItem}
            onAddCustomItem={onAddCustomItem}
            onEditCustomItem={onEditCustomItem}
            onAdjustQuantity={onAdjustQuantity}
            onMoveOrStackItem={onMoveOrStackItem}
            onAdjustCapacity={onAdjustCapacity}
            onSetCurrency={onSetCurrency}
            onConsumeItem={onConsumeItem}
            onRemoveItem={onRemoveItem}
          />
        </section>
      )}
      </div>

      <div className="short-tabs" role="tablist" aria-label="Short view sections">
        {(
          [
            ['character', 'Character'],
            ['spells', 'Spells'],
            ['skills', 'Skills'],
            ['inventory', 'Inventory'],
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
