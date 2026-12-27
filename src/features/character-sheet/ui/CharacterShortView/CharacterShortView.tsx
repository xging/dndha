import { useRef, useState } from 'react'
import {
  getClass,
  getItem,
  getSpecies,
  getSpell,
  getSubclass,
  SKILLS,
} from '../../compendium'
import {
  ABILITY_IDS,
  type AbilityId,
  type CharacterRecord,
  type EquipmentRecord,
} from '../../domain/character'
import {
  abilityModifier,
  skillBonus,
} from '../../rules/engine'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import type { InfoPanelContent } from '../InfoPanel/InfoPanel'
import { InventoryGrid } from '../Inventory/InventoryGrid'
import { RpgItemIcon, ShortTabIcon, resolveItemIconId, type RpgIconId } from '../Inventory/RpgIcons'
import './CharacterShortView.css'

export const DEFAULT_FULL_BODY_IMAGE = '/assets/character-sheet/default-silhouette.webp'
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

type ShortTab = 'character' | 'spells' | 'skills' | 'inventory'

export type CharacterShortViewProps = {
  character: CharacterRecord
  abilities: Record<AbilityId, number>
  computedAc: number
  computedInitiative: number
  computedSpeed: number
  canCastSpells: boolean
  spellSaveDC: number | null
  spellAttack: number | null
  spellAbility: AbilityId | undefined
  spellSlots: number[]
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  saveError: string | null
  inventoryError: string | null
  equipmentError: string | null
  onBack: () => void
  onSwitchToFullView: () => void
  onRetrySave: () => void
  onAdjustHp: (delta: number) => void
  onOpenAbilityInfo: (ability: AbilityId) => void
  onOpenInfo: (info: InfoPanelContent) => void
  onAdjustFeatureUses: (featureId: string, delta: number) => void
  onToggleSpellPrepared: (spellId: string) => void
  onAdjustSpellSlot: (levelIndex: number, delta: number) => void
  onSetFullBodyImage: (dataUrl: string | null) => void
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: {
    name: string
    iconId: RpgIconId
    description: string
    quantity: number
  }) => void
  onEditCustomItem: (
    itemId: string,
    updates: { name: string; iconId: RpgIconId; description: string; quantity: number },
  ) => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onMoveOrStackItem: (itemId: string, targetSlot: number) => void
  onAdjustCapacity: (delta: number) => void
  onSetCurrency: (coin: keyof CharacterRecord['currency'], raw: string) => void
  onConsumeItem: (itemId: string) => void
  onEquipItem: (itemId: string, slot?: 'main' | 'off' | 'accessory') => void
  onUnequipItem: (slot: keyof EquipmentRecord | 'accessory', itemId?: string) => void
  onRemoveItem: (itemId: string) => void
}

type EquipmentSlotDef = {
  key: string
  label: string
  shortLabel: string
  ghostIcon: RpgIconId
  slot: keyof EquipmentRecord | 'accessory'
  itemId: string | null
}

export function CharacterShortView({
  character,
  abilities,
  computedAc,
  computedInitiative,
  computedSpeed,
  canCastSpells,
  spellSaveDC,
  spellAttack,
  spellAbility,
  spellSlots,
  saveStatus,
  saveError,
  inventoryError,
  equipmentError,
  onBack,
  onSwitchToFullView,
  onRetrySave,
  onAdjustHp,
  onOpenAbilityInfo,
  onOpenInfo,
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
  onEquipItem,
  onUnequipItem,
  onRemoveItem,
}: CharacterShortViewProps) {
  const [activeTab, setActiveTab] = useState<ShortTab>('character')
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const species = getSpecies(character.speciesId)
  const cls = getClass(character.classId)
  const subclass = character.subclassId ? getSubclass(character.subclassId) : null
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  const hpTone = hpShare > 0.5 ? '' : hpShare > 0.25 ? ' is-hurt' : ' is-critical'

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

  const handleFullBodyUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setImageError('Please choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image must be 2 MB or smaller.')
      return
    }
    setImageError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSetFullBodyImage(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const leftSlots: EquipmentSlotDef[] = [
    {
      key: 'main',
      ghostIcon: 'sword',
      label: 'Main Hand',
      shortLabel: 'Main',
      slot: 'mainHandItemInstanceId',
      itemId: character.equipment.mainHandItemInstanceId,
    },
    {
      key: 'armor',
      ghostIcon: 'armor-light',
      label: 'Armor',
      shortLabel: 'Armor',
      slot: 'armorItemInstanceId',
      itemId: character.equipment.armorItemInstanceId,
    },
    {
      key: 'acc-1',
      ghostIcon: 'ring',
      label: 'Accessory 1',
      shortLabel: 'Trinket',
      slot: 'accessory',
      itemId: character.equipment.accessoryItemInstanceIds[0] ?? null,
    },
  ]

  const rightSlots: EquipmentSlotDef[] = [
    {
      key: 'off',
      ghostIcon: 'dagger',
      label: 'Off Hand',
      shortLabel: 'Off',
      slot: 'offHandItemInstanceId',
      itemId: character.equipment.offHandItemInstanceId,
    },
    {
      key: 'shield',
      ghostIcon: 'shield',
      label: 'Shield',
      shortLabel: 'Shield',
      slot: 'shieldItemInstanceId',
      itemId: character.equipment.shieldItemInstanceId,
    },
    {
      key: 'acc-2',
      ghostIcon: 'ring',
      label: 'Accessory 2',
      shortLabel: 'Trinket',
      slot: 'accessory',
      itemId: character.equipment.accessoryItemInstanceIds[1] ?? null,
    },
  ]

  const renderEquipSlot = (def: EquipmentSlotDef) => {
    const item = def.itemId
      ? character.inventory.find((inv) => inv.id === def.itemId) ?? null
      : null
    const catalogItem = item?.catalogItemId ? getItem(item.catalogItemId) ?? null : null
    const itemName = item?.customName ?? catalogItem?.name ?? null
    const iconId = item ? resolveItemIconId(item, catalogItem) : null

    return (
      <div key={def.key} className={`short-equip-slot${item ? ' has-item' : ''}`}>
        <button
          type="button"
          className="short-equip-btn"
          aria-label={itemName ? `${def.label}: ${itemName}` : `${def.label}: Empty`}
          title={itemName ? `${def.label}: ${itemName}` : `${def.label} (Empty)`}
          onClick={() => {
            if (item && itemName) {
              onOpenInfo({
                title: itemName,
                subtitle: `${def.label} · ${catalogItem?.category ?? 'Equipped'}`,
                description: item.description ?? catalogItem?.description ?? 'Equipped item.',
                details: [
                  ...(catalogItem?.damage ? [{ label: 'Damage', value: catalogItem.damage }] : []),
                  ...(catalogItem?.armorBase
                    ? [{ label: 'Base AC', value: String(catalogItem.armorBase) }]
                    : []),
                  ...(catalogItem ? [{ label: 'Weight', value: `${catalogItem.weight} lb` }] : []),
                ],
              })
            } else {
              setActiveTab('inventory')
            }
          }}
        >
          {iconId ? (
            <RpgItemIcon iconId={iconId} className="short-equip-icon" />
          ) : (
            <>
              <RpgItemIcon iconId={def.ghostIcon} className="short-equip-ghost" />
              <span className="short-equip-placeholder">{def.shortLabel}</span>
            </>
          )}
        </button>
        {item && (
          <button
            type="button"
            className="short-equip-unequip"
            aria-label={`Unequip ${def.label}`}
            title={`Unequip ${def.label}`}
            onClick={() => onUnequipItem(def.slot, item.id)}
          >
            ×
          </button>
        )}
      </div>
    )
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
            <p className="short-sub">
              Level {character.level} {species?.name ?? character.speciesId}{' '}
              {cls?.name ?? character.classId}
              {subclass ? `, ${subclass.name}` : ''}
            </p>
          </div>
          {(saveStatus === 'saving' || saveStatus === 'saved') && (
            <span className={`short-save-dot is-${saveStatus}`} role="status">
              <span className="short-sr-only">{saveStatus === 'saving' ? 'Saving…' : 'Saved'}</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <button
              type="button"
              className="short-text-btn is-error"
              role="alert"
              title={saveError ?? 'Save failed'}
              onClick={onRetrySave}
            >
              Retry save
            </button>
          )}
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
              <strong>{character.currentHp}</strong> / {character.maxHp}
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
            <dd>{computedAc}</dd>
          </div>
          <div>
            <dt>Initiative</dt>
            <dd>{formatSigned(computedInitiative)}</dd>
          </div>
          <div>
            <dt>Speed</dt>
            <dd>{computedSpeed} ft</dd>
          </div>
        </dl>
      </header>

      <div className="short-body" key={activeTab}>
      {activeTab === 'character' && (
        <section className="short-character-tab" aria-label="Character overview">
          <div className="short-stage">
            <img
              src={character.fullBodyImageDataUrl || DEFAULT_FULL_BODY_IMAGE}
              alt={
                character.fullBodyImageDataUrl
                  ? `${character.name} full-body portrait`
                  : 'Default character silhouette'
              }
              className="short-figure-img"
            />

            <div className="short-equip-col is-left" role="group" aria-label="Left equipment slots">
              {leftSlots.map(renderEquipSlot)}
            </div>
            <div className="short-equip-col is-right" role="group" aria-label="Right equipment slots">
              {rightSlots.map(renderEquipSlot)}
            </div>

            <div className="short-figure-controls">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Upload full-body character image"
                className="short-file-input"
                onChange={handleFullBodyUpload}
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
            </div>
            {imageError && (
              <p className="short-stage-error" role="alert">
                {imageError}
              </p>
            )}
          </div>

          <div className="short-abilities-strip" aria-label="Ability scores">
            {ABILITY_IDS.map((ability) => {
              const score = abilities[ability]
              const mod = abilityModifier(score)
              return (
                <button
                  key={ability}
                  type="button"
                  className="short-ability-pill"
                  onClick={() => onOpenAbilityInfo(ability)}
                >
                  <strong className="short-ability-mod">{formatSigned(mod)}</strong>
                  <span className="short-ability-code">
                    {ability.toUpperCase()} <span className="short-ability-score">{score}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {activeTab === 'spells' && (
        <section className="short-panel" aria-label="Spells">
          {!canCastSpells ? (
            <div className="short-empty-state">
              <p>This character does not have spellcasting.</p>
            </div>
          ) : (
            <>
              <dl className="short-stats">
                <div>
                  <dt>Save DC</dt>
                  <dd>{spellSaveDC}</dd>
                </div>
                <div>
                  <dt>Attack</dt>
                  <dd>{formatSigned(spellAttack ?? 0)}</dd>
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
                          onClick={() => onAdjustSpellSlot(levelIndex, 1)}
                        >
                          <span>Lvl {levelIndex + 1}</span>
                          <span className="short-pips" aria-hidden="true">
                            {Array.from({ length: maxSlots }, (_, index) => (
                              <i key={index} className={index < remaining ? 'is-full' : ''} />
                            ))}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="short-slot-restore"
                          aria-label={`Restore ${levelIndex + 1}-level spell slot`}
                          disabled={spent <= 0}
                          onClick={() => onAdjustSpellSlot(levelIndex, -1)}
                        >
                          +
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {character.spells.length === 0 ? (
                <div className="short-empty-state">
                  <p>No spells learned yet. Add spells in Full View.</p>
                </div>
              ) : (
                [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => {
                  const spells = character.spells
                    .map((known) => ({ known, spell: getSpell(known.spellId) }))
                    .filter(({ spell }) => spell?.level === level)
                  if (spells.length === 0) return null
                  return (
                    <div className="short-spell-group" key={level}>
                      <h3>{level === 0 ? 'Cantrips' : `Level ${level}`}</h3>
                      <ul className="sheet-feature-list">
                        {spells.map(({ known, spell }) =>
                          spell ? (
                            <li className="sheet-spell-item" key={spell.id}>
                              <button
                                type="button"
                                className="sheet-feature-main"
                                onClick={() =>
                                  onOpenInfo({
                                    title: spell.name,
                                    subtitle: `${spell.school} · ${
                                      level === 0 ? 'Cantrip' : `Level ${level}`
                                    }`,
                                    description: spell.description,
                                    details: [
                                      { label: 'Casting time', value: spell.castingTime },
                                      { label: 'Range', value: spell.range },
                                      { label: 'Components', value: spell.components },
                                      { label: 'Duration', value: spell.duration },
                                    ],
                                  })
                                }
                              >
                                <span className="sheet-feature-name">{spell.name}</span>
                                <span className="sheet-feature-source">
                                  {known.prepared ? 'Prepared' : 'Known'}
                                  {spell.concentration ? ', concentration' : ''}
                                </span>
                              </button>
                              {level > 0 && (
                                <button
                                  type="button"
                                  className="short-prepare"
                                  aria-label={`${known.prepared ? 'Unprepare' : 'Prepare'} ${spell.name}`}
                                  aria-pressed={known.prepared}
                                  onClick={() => onToggleSpellPrepared(spell.id)}
                                >
                                  <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M6 12.5l4 4 8-9" />
                                  </svg>
                                </button>
                              )}
                            </li>
                          ) : null,
                        )}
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
            <ul className="sheet-list">
              {SKILLS.map((skill) => {
                const record = character.skills.find((s) => s.skillId === skill.id)
                const proficiency = record?.proficiency ?? 'none'
                const bonus = skillBonus({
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
                      onClick={() =>
                        onOpenInfo({
                          title: skill.name,
                          subtitle: `${ABILITY_LABELS[skill.ability]} skill`,
                          description: `Uses ${ABILITY_LABELS[skill.ability]} modifier (${proficiency}).`,
                          details: [
                            { label: 'Proficiency', value: proficiency },
                            {
                              label: 'Ability modifier',
                              value: formatSigned(abilityModifier(abilities[skill.ability])),
                            },
                            { label: 'Total bonus', value: formatSigned(bonus) },
                          ],
                        })
                      }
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
                      <strong className="sheet-list-bonus">{formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="short-section-block">
            <h2 className="sheet-section-title">Features &amp; Abilities</h2>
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
        </section>
      )}

      {activeTab === 'inventory' && (
        <section className="short-panel" aria-label="Inventory">
          <InventoryGrid
            character={character}
            inventoryError={inventoryError}
            equipmentError={equipmentError}
            onAddCatalogItem={onAddCatalogItem}
            onAddCustomItem={onAddCustomItem}
            onEditCustomItem={onEditCustomItem}
            onAdjustQuantity={onAdjustQuantity}
            onMoveOrStackItem={onMoveOrStackItem}
            onAdjustCapacity={onAdjustCapacity}
            onSetCurrency={onSetCurrency}
            onConsumeItem={onConsumeItem}
            onEquipItem={onEquipItem}
            onUnequipItem={onUnequipItem}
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
