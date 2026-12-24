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

export const DEFAULT_FULL_BODY_IMAGE = '/assets/character-sheet/default-silhouette.png'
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
      label: 'Main Hand',
      shortLabel: 'Main',
      slot: 'mainHandItemInstanceId',
      itemId: character.equipment.mainHandItemInstanceId,
    },
    {
      key: 'armor',
      label: 'Armor',
      shortLabel: 'Armor',
      slot: 'armorItemInstanceId',
      itemId: character.equipment.armorItemInstanceId,
    },
    {
      key: 'acc-1',
      label: 'Accessory 1',
      shortLabel: 'Acc',
      slot: 'accessory',
      itemId: character.equipment.accessoryItemInstanceIds[0] ?? null,
    },
  ]

  const rightSlots: EquipmentSlotDef[] = [
    {
      key: 'off',
      label: 'Off Hand',
      shortLabel: 'Off',
      slot: 'offHandItemInstanceId',
      itemId: character.equipment.offHandItemInstanceId,
    },
    {
      key: 'shield',
      label: 'Shield',
      shortLabel: 'Shield',
      slot: 'shieldItemInstanceId',
      itemId: character.equipment.shieldItemInstanceId,
    },
    {
      key: 'acc-2',
      label: 'Accessory 2',
      shortLabel: 'Acc',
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
            <span className="short-equip-placeholder">{def.shortLabel}</span>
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
      <nav className="short-nav" aria-label="Short view navigation">
        <button
          type="button"
          className="sheet-btn sheet-topbar-icon-btn"
          aria-label="Back to characters"
          onClick={onBack}
        >
          <span className="sheet-topbar-icon" aria-hidden="true">
            ←
          </span>
          <span className="sheet-topbar-label">Characters</span>
        </button>

        <div className="short-nav-right">
          {saveStatus === 'saving' && (
            <span className="sheet-save-status" role="status">
              Saving…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="sheet-save-status is-saved" role="status">
              Saved
            </span>
          )}
          {saveStatus === 'error' && (
            <button
              type="button"
              className="sheet-save-status is-error"
              role="alert"
              title={saveError ?? 'Save failed'}
              onClick={onRetrySave}
            >
              Retry
            </button>
          )}
          <button
            type="button"
            className="sheet-btn short-full-btn"
            onClick={onSwitchToFullView}
          >
            Full View
          </button>
        </div>
      </nav>

      <header className="short-header" aria-label="Character summary">
        <div className="short-identity">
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
              Lvl {character.level} {species?.name ?? character.speciesId}{' '}
              {cls?.name ?? character.classId}
              {subclass ? ` · ${subclass.name}` : ''}
            </p>
          </div>
        </div>

        <div className="short-hp-strip">
          <div className="short-hp-top">
            <span className="short-hp-label">
              HP <strong>{character.currentHp}</strong>/{character.maxHp}
              {character.tempHp > 0 && (
                <span className="sheet-temp-badge">+{character.tempHp}</span>
              )}
            </span>
            <div className="short-hp-btns">
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 5"
                onClick={() => onAdjustHp(-5)}
              >
                −5
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 1"
                onClick={() => onAdjustHp(-1)}
              >
                −1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 1"
                onClick={() => onAdjustHp(1)}
              >
                +1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 5"
                onClick={() => onAdjustHp(5)}
              >
                +5
              </button>
            </div>
          </div>
          <div className="sheet-hp-track" aria-hidden="true">
            <span className="sheet-hp-fill" style={{ transform: `scaleX(${hpShare})` }} />
          </div>
        </div>

        <div className="short-combat-badges">
          <div className="short-badge">
            <span>AC</span>
            <strong>{computedAc}</strong>
          </div>
          <div className="short-badge">
            <span>Init</span>
            <strong>{formatSigned(computedInitiative)}</strong>
          </div>
          <div className="short-badge">
            <span>Speed</span>
            <strong>{computedSpeed} ft</strong>
          </div>
        </div>
      </header>

      <nav className="short-tabs" role="tablist" aria-label="Short view sections">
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
      </nav>

      {activeTab === 'character' && (
        <section className="short-character-tab" aria-label="Character overview">
          <div className="short-paperdoll">
            <div className="short-equip-col" aria-label="Left equipment slots">
              {leftSlots.map(renderEquipSlot)}
            </div>

            <div className="short-figure-wrap">
              <div className="short-figure-frame">
                <img
                  src={character.fullBodyImageDataUrl || DEFAULT_FULL_BODY_IMAGE}
                  alt={
                    character.fullBodyImageDataUrl
                      ? `${character.name} full-body portrait`
                      : 'Default character silhouette'
                  }
                  className="short-figure-img"
                />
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
                <button
                  type="button"
                  className="sheet-chip-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {character.fullBodyImageDataUrl ? 'Replace Art' : 'Upload Art'}
                </button>
                {character.fullBodyImageDataUrl && (
                  <button
                    type="button"
                    className="sheet-chip-btn is-danger"
                    onClick={() => onSetFullBodyImage(null)}
                  >
                    Remove
                  </button>
                )}
              </div>
              {imageError && (
                <p className="sheet-inline-error" role="alert">
                  {imageError}
                </p>
              )}
            </div>

            <div className="short-equip-col" aria-label="Right equipment slots">
              {rightSlots.map(renderEquipSlot)}
            </div>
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
                  <span className="short-ability-code">{ability.toUpperCase()}</span>
                  <strong className="short-ability-mod">{formatSigned(mod)}</strong>
                  <span className="short-ability-score">{score}</span>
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
              <div className="short-spell-stats">
                <div className="short-badge">
                  <span>Save DC</span>
                  <strong>{spellSaveDC}</strong>
                </div>
                <div className="short-badge">
                  <span>Attack</span>
                  <strong>{spellAttack !== null ? formatSigned(spellAttack) : '+0'}</strong>
                </div>
                {spellAbility && (
                  <div className="short-badge">
                    <span>Ability</span>
                    <strong>{spellAbility.toUpperCase()}</strong>
                  </div>
                )}
              </div>

              {spellSlots.length > 0 && (
                <div className="short-spell-slots" aria-label="Spell slots">
                  {spellSlots.map((maxSlots, levelIndex) => {
                    const spent = character.spellSlotOverrides?.[String(levelIndex)] ?? 0
                    const remaining = Math.max(0, maxSlots - spent)
                    return (
                      <div className="sheet-spell-slot-row" key={levelIndex}>
                        <span>Lvl {levelIndex + 1}</span>
                        <div className="sheet-feature-uses">
                          <button
                            type="button"
                            className="sheet-chip-btn"
                            aria-label={`Restore ${levelIndex + 1}-level spell slot`}
                            disabled={spent <= 0}
                            onClick={() => onAdjustSpellSlot(levelIndex, -1)}
                          >
                            +
                          </button>
                          <span>
                            {remaining}/{maxSlots}
                          </span>
                          <button
                            type="button"
                            className="sheet-chip-btn"
                            aria-label={`Use ${levelIndex + 1}-level spell slot`}
                            disabled={remaining <= 0}
                            onClick={() => onAdjustSpellSlot(levelIndex, 1)}
                          >
                            −
                          </button>
                        </div>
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
                                <span className="sheet-feature-name">✦ {spell.name}</span>
                                <span className="sheet-feature-source">
                                  {known.prepared ? 'Prepared' : 'Known'}
                                  {spell.concentration ? ' · Conc.' : ''}
                                </span>
                              </button>
                              {level > 0 && (
                                <button
                                  type="button"
                                  className="sheet-chip-btn"
                                  aria-pressed={known.prepared}
                                  onClick={() => onToggleSpellPrepared(spell.id)}
                                >
                                  {known.prepared ? 'Prepared' : 'Prepare'}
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
            <h2 className="sheet-section-title">Features &amp; Abilities</h2>
            {character.features.length === 0 ? (
              <p className="sheet-empty">No features recorded yet.</p>
            ) : (
              <ul className="sheet-feature-list">
                {character.features.map((feature) => (
                  <li key={feature.id} className="sheet-feature-item">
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

          <div className="short-section-block">
            <h2 className="sheet-section-title">Skills</h2>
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
                        {skill.name}{' '}
                        <span className="sheet-skill-ability">{skill.ability.toUpperCase()}</span>
                      </span>
                      <strong className="sheet-list-bonus">{formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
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
  )
}
