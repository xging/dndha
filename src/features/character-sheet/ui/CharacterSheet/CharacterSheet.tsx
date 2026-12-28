import { useState } from 'react'
import {
  CLASSES,
  getClass,
  getSpecies,
  getSubclass,
  SPECIES,
  SPELLS,
  SKILLS,
} from '../../compendium'
import { FEATS, getFeat } from '../../compendium/feats'
import { groupCharacterSpells } from '../../compendium/spells'
import {
  ABILITY_IDS,
  createFreeCharacterData,
  type AbilityId,
  type CharacterRecord,
  type ItemBonuses,
} from '../../domain/character'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import { equipmentBonusSources, equipmentStats, freeStatBonuses } from '../../domain/equipmentStats'
import { freeProfileLabel } from '../../domain/freeCharacter'
import { useCharacterSheet } from '../../hooks/useCharacterSheet'
import {
  abilityModifier,
  applyLongRest,
  applyDamage,
  applyHealing,
  applyShortRest,
  armorClass,
  averageHitDie,
  hpGainForLevel,
  initiativeBonus,
  proficiencyBonus,
  savingThrowBonus,
  skillBonus,
  spellAttackBonus,
  spellSaveDc,
  spellSlotsForLevel,
} from '../../rules/engine'
import type { CharacterRepository } from '../../services/characterRepository'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import {
  CharacterShortView,
  DEFAULT_FULL_BODY_IMAGE,
} from '../CharacterShortView/CharacterShortView'
import { EquipmentDialogs } from '../Equipment/EquipmentDialogs'
import { EquipmentBar, EquipmentDoll, ExtraSlots } from '../Equipment/EquipmentDoll'
import { useEquipment } from '../Equipment/useEquipment'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import { useCharacterInventory } from '../Inventory/useCharacterInventory'
import { InventoryGrid } from '../Inventory/InventoryGrid'
import { FreeRollButton } from './FreeRollButton'
import { FreeSheetPanel, type FreeSheetSelection } from './FreeSheetPanel'
import './FreeCharacterControls.css'
import './CharacterSheet.css'

const ABILITY_DESCRIPTIONS: Record<AbilityId, string> = {
  str: 'Measures bodily power, athletic training, and the extent to which you can exert raw physical force.',
  dex: 'Measures agility, reflexes, balance, stealth, and precision with finesse or ranged weapons.',
  con: 'Measures health, stamina, vital force, Hit Points, and resilience against poison or exhaustion.',
  int: 'Measures mental acuity, accuracy of recall, arcane knowledge, and logical deduction.',
  wis: 'Measures awareness, intuition, insight into others, and attunement to the world around you.',
  cha: 'Measures force of personality, persuasiveness, leadership, and confidence.',
}

export type CharacterSheetProps = {
  character: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  repository: CharacterRepository
  initialViewMode?: 'short' | 'full'
  onBack: () => void
  onEdit: (character: CharacterRecord) => void
  onSaved?: (saved: CharacterRecord) => void
}

type SheetTab = 'core' | 'spells' | 'gear' | 'details'

export function CharacterSheet({
  character: initialCharacter,
  campaignRules,
  repository,
  initialViewMode = 'full',
  onBack,
  onEdit,
  onSaved,
}: CharacterSheetProps) {
  const { character, saveStatus, saveError, updateCharacter, retrySave, flushSave, getLatestCharacter } = useCharacterSheet(
    initialCharacter,
    repository,
    onSaved,
  )
  const {
    inventoryError, addCatalogItem, addCustomItem, editCustomItem, adjustInventoryQuantity,
    moveInventoryItem, adjustCapacity, setCurrency, consumeInventoryItem, removeInventoryItem,
  } = useCharacterInventory(updateCharacter)
  const [viewMode, setViewMode] = useState<'short' | 'full'>(initialViewMode)
  const [hpInput, setHpInput] = useState('')
  const [info, setInfo] = useState<(InfoPanelContent & { rollBonus?: number }) | null>(null)
  const [freeSelection, setFreeSelection] = useState<FreeSheetSelection | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [restModal, setRestModal] = useState<'short' | 'long' | null>(null)
  const [hitDiceToSpend, setHitDiceToSpend] = useState(1)
  const [levelUpModal, setLevelUpModal] = useState(false)
  const [levelUpChoice, setLevelUpChoice] = useState<'asi' | 'feat'>('asi')
  const [levelUpAsiA, setLevelUpAsiA] = useState<AbilityId>('str')
  const [levelUpAsiB, setLevelUpAsiB] = useState<AbilityId>('str')
  const [levelUpFeatId, setLevelUpFeatId] = useState(FEATS[0]?.id ?? '')
  const [levelUpSpellId, setLevelUpSpellId] = useState('')
  const [activeTab, setActiveTab] = useState<SheetTab>('core')

  const species =
    campaignRules?.species.find((entry) => entry.id === character.speciesId) ??
    getSpecies(character.speciesId)
  const cls =
    campaignRules?.classes.find((entry) => entry.id === character.classId) ??
    getClass(character.classId)
  const subclass = character.subclassId ? getSubclass(character.subclassId) : null
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const itemStats = equipmentStats(character)
  const freeStat = (base: number | null, key: keyof ItemBonuses): number | null => {
    const item = itemStats.bonuses[key]
    return base === null && item === undefined ? null : (base ?? 0) + (item ?? 0)
  }
  const abilities = free ? Object.fromEntries(ABILITY_IDS.map((ability) => [
    ability, character.abilities[ability] + (itemStats.bonuses[ability] ?? 0),
  ])) as CharacterRecord['abilities'] : itemStats.abilities
  const freeItems = free ? equipmentBonusSources(character) : []
  const equipment = useEquipment({
    character,
    updateCharacter,
    classes: campaignRules?.classes ?? CLASSES,
    species: campaignRules?.species ?? SPECIES,
  })
  const pb = proficiencyBonus(character.level)
  const maxLevel = campaignRules?.maxLevel ?? 20
  const abilityCap = campaignRules?.abilityCap ?? 20

  const computedAc =
    character.armorClassOverride ??
    armorClass({
      dexScore: abilities.dex,
      armor: itemStats.armor,
      shieldBonus: itemStats.shieldBonus,
      miscBonus: itemStats.bonuses.ac,
    })

  const computedInitiative =
    character.initiativeBonusOverride ??
    initiativeBonus({ dexScore: abilities.dex, miscBonus: itemStats.bonuses.initiative })
  const computedSpeed =
    character.speedOverride ?? Math.max(0, (species?.speed ?? 30) + (itemStats.bonuses.speed ?? 0))
  const hitDiceRemaining = Math.max(0, character.level - character.hitDiceUsed)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0
  const canCastSpells = cls?.spellcasting !== undefined && cls.spellcasting !== 'none'
  const spellAbility = cls?.spellcastingAbility
  const spellAbilityScore = spellAbility ? abilities[spellAbility] : 10
  const spellSaveDC = canCastSpells
    ? spellSaveDc({ castingAbilityScore: spellAbilityScore, level: character.level }) +
      (itemStats.bonuses.spellSaveDc ?? 0)
    : null
  const spellAttack = canCastSpells
    ? spellAttackBonus({ castingAbilityScore: spellAbilityScore, level: character.level }) +
      (itemStats.bonuses.spellAttack ?? 0)
    : null
  const spellSlots = canCastSpells
    ? spellSlotsForLevel(character.level, cls?.spellcasting ?? 'none')
    : []

  const leave = async (edit: boolean) => {
    if (leaving) return
    if (free) {
      setLeaving(true)
      const saved = await flushSave()
      setLeaving(false)
      if (!saved) return
    }
    if (edit) onEdit(getLatestCharacter())
    else onBack()
  }

  const adjustHp = (delta: number) => {
    updateCharacter((current) => {
      if (free) {
        return { ...current, currentHp: Math.min(current.maxHp, Math.max(0, current.currentHp + delta)) }
      }
      const hpState = {
        currentHp: current.currentHp,
        maxHp: current.maxHp,
        tempHp: current.tempHp,
      }
      const nextHp = delta < 0 ? applyDamage(hpState, -delta) : applyHealing(hpState, delta)
      return { ...current, ...nextHp }
    })
  }

  const applyCustomHp = (mode: 'damage' | 'heal') => {
    const parsed = Number.parseInt(hpInput, 10)
    if (Number.isNaN(parsed) || parsed <= 0) return
    adjustHp(mode === 'damage' ? -parsed : parsed)
    setHpInput('')
  }

  const setTempHp = (raw: string) => {
    const parsed = raw === '' ? 0 : Number.parseInt(raw, 10)
    if (Number.isNaN(parsed) || parsed < 0) return
    updateCharacter((current) => ({ ...current, tempHp: parsed }))
  }

  const toggleDeathSave = (kind: 'success' | 'failure', index: number) => {
    updateCharacter((current) => {
      const field = kind === 'success' ? 'deathSavesSuccesses' : 'deathSavesFailures'
      const currentCount = current[field]
      const nextCount = currentCount === index + 1 ? index : index + 1
      return { ...current, [field]: Math.min(3, Math.max(0, nextCount)) }
    })
  }

  const adjustFeatureUses = (featureId: string, delta: number) => {
    updateCharacter((current) => ({
      ...current,
      features: current.features.map((feature) => {
        if (feature.id !== featureId || feature.maxUses === null) return feature
        const currentUses = feature.usesRemaining ?? feature.maxUses
        const nextUses = Math.min(feature.maxUses, Math.max(0, currentUses + delta))
        return { ...feature, usesRemaining: nextUses }
      }),
    }))
  }

  const adjustFreeResource = (id: string, delta: number) => updateCharacter((current) => {
    if (!current.free) return current
    return {
      ...current, free: {
        ...current.free,
        resources: current.free.resources.map((resource) => resource.id === id ? {
          ...resource, current: Math.min(resource.max, Math.max(0, resource.current + delta)),
        } : resource),
      },
    }
  })

  const addSpell = (spellId: string) => {
    if (!spellId || character.spells.some((spell) => spell.spellId === spellId)) return
    updateCharacter((current) => ({
      ...current,
      spells: [...current.spells, { spellId, prepared: false }],
    }))
  }

  const removeSpell = (spellId: string) => {
    updateCharacter((current) => ({
      ...current,
      spells: current.spells.filter((spell) => spell.spellId !== spellId),
    }))
  }

  const toggleSpellPrepared = (spellId: string) => {
    updateCharacter((current) => ({
      ...current,
      spells: current.spells.map((spell) =>
        spell.spellId === spellId ? { ...spell, prepared: !spell.prepared } : spell,
      ),
    }))
  }

  const adjustSpellSlot = (levelIndex: number, delta: number) => {
    const maxSlots = spellSlots[levelIndex] ?? 0
    if (maxSlots <= 0) return
    updateCharacter((current) => {
      const spent = current.spellSlotOverrides?.[String(levelIndex)] ?? 0
      const nextSpent = Math.min(maxSlots, Math.max(0, spent + delta))
      return {
        ...current,
        spellSlotOverrides: {
          ...(current.spellSlotOverrides ?? {}),
          [String(levelIndex)]: nextSpent,
        },
      }
    })
  }

  // An imported pack may reuse the base id, so the id alone does not mean unmodified rules.
  const usesBaseRules =
    character.campaignId === BASE_CAMPAIGN_PACK_ID &&
    (campaignRules?.pack ?? BASE_CAMPAIGN_PACK) === BASE_CAMPAIGN_PACK

  const setFullBodyImage = (dataUrl: string | null) => {
    updateCharacter((current) => ({
      ...current,
      fullBodyImageDataUrl: dataUrl,
    }))
  }

  const setNote = (field: keyof CharacterRecord['notes'], value: string) => {
    updateCharacter((current) => ({
      ...current,
      notes: { ...current.notes, [field]: value },
    }))
  }

  const openShortRest = () => {
    setHitDiceToSpend(1)
    setRestModal('short')
  }

  const confirmShortRest = () => {
    const hitDie = cls?.hitDie ?? 8
    const conModifier = abilityModifier(abilities.con)
    const healingPerDie = Math.max(1, averageHitDie(hitDie) + conModifier)
    updateCharacter((current) =>
      applyShortRest(current, {
        hitDiceToSpend,
        healingAmount: hitDiceToSpend * healingPerDie,
      }),
    )
    setRestModal(null)
  }

  const confirmLongRest = () => {
    updateCharacter((current) => applyLongRest(current))
    setRestModal(null)
  }

  const openLevelUp = () => {
    if (character.level >= maxLevel) return
    setLevelUpChoice([4, 8, 12, 16, 19].includes(character.level + 1) ? 'asi' : 'feat')
    setLevelUpAsiA('str')
    setLevelUpAsiB('str')
    setLevelUpFeatId(FEATS[0]?.id ?? '')
    setLevelUpSpellId('')
    setLevelUpModal(true)
  }

  const confirmLevelUp = () => {
    updateCharacter((current) => {
      const nextLevel = Math.min(maxLevel, current.level + 1)
      const nextAbilities = { ...current.abilities }
      let featFeature: CharacterRecord['features'][number] | null = null
      let toughBonus = 0

      if ([4, 8, 12, 16, 19].includes(nextLevel) && levelUpChoice === 'asi') {
        nextAbilities[levelUpAsiA] = Math.min(abilityCap, nextAbilities[levelUpAsiA] + 1)
        nextAbilities[levelUpAsiB] = Math.min(abilityCap, nextAbilities[levelUpAsiB] + 1)
      }

      if (levelUpChoice === 'feat') {
        const feat = getFeat(levelUpFeatId)
        if (feat) {
          featFeature = {
            id: `feat-${feat.id}`,
            source: 'feat',
            name: feat.name,
            description: feat.description,
            usesRemaining: null,
            maxUses: null,
            recharge: null,
          }
          if (feat.id === 'tough') toughBonus = 2
          if (feat.id === 'keen-mind') {
            nextAbilities.int = Math.min(abilityCap, nextAbilities.int + 1)
          }
        }
      }

      const hpGain =
        hpGainForLevel({
          hitDie: cls?.hitDie ?? 8,
          conScore: current.abilityOverrides.con ?? nextAbilities.con,
          roll: campaignRules?.hpPerLevel === 'maximum' ? (cls?.hitDie ?? 8) : undefined,
        }) + toughBonus
      const nextMaxHp = current.maxHp + hpGain
      const abilityOverrides = { ...current.abilityOverrides }
      for (const ability of ABILITY_IDS) {
        if (abilityOverrides[ability] === current.abilities[ability]) {
          delete abilityOverrides[ability]
        }
      }

      return {
        ...current,
        level: nextLevel,
        abilities: nextAbilities,
        abilityOverrides,
        maxHp: nextMaxHp,
        currentHp: Math.min(nextMaxHp, current.currentHp + hpGain),
        hitDiceUsed: Math.min(nextLevel, current.hitDiceUsed),
        features:
          featFeature && !current.features.some((feature) => feature.id === featFeature?.id)
            ? [...current.features, featFeature]
            : current.features,
        spells:
          levelUpSpellId &&
          !current.spells.some((spell) => spell.spellId === levelUpSpellId)
            ? [...current.spells, { spellId: levelUpSpellId, prepared: true }]
            : current.spells,
        updatedAt: Date.now(),
      }
    })
    setLevelUpModal(false)
  }

  const openAbilityInfo = (ability: AbilityId) => {
    if (free) {
      setFreeSelection({ kind: 'ability', ability })
      return
    }
    const score = abilities[ability]
    const linkedSkills = SKILLS.filter((s) => s.ability === ability).map((s) => s.name)
    setInfo({
      title: ABILITY_LABELS[ability],
      subtitle: `Score ${score} (${formatSigned(abilityModifier(score))})`,
      description: ABILITY_DESCRIPTIONS[ability],
      details: [
        { label: 'Base score', value: String(character.abilities[ability]) },
        ...(itemStats.bonuses[ability] && character.abilityOverrides[ability] === undefined
          ? [{ label: 'Item bonus', value: formatSigned(itemStats.bonuses[ability]) }]
          : []),
        { label: 'Modifier', value: formatSigned(abilityModifier(score)) },
        {
          label: 'Linked skills',
          value: linkedSkills.length > 0 ? linkedSkills.join(', ') : 'None',
        },
      ],
    })
  }

  if (viewMode === 'short') {
    return (
      <main className="sheet-shell is-short">
        <div className="sheet-inner">
          <CharacterShortView
            character={character}
            abilities={abilities}
            computedAc={computedAc}
            computedInitiative={computedInitiative}
            computedSpeed={computedSpeed}
            canCastSpells={canCastSpells}
            spellSaveDC={spellSaveDC}
            spellAttack={spellAttack}
            spellAbility={spellAbility}
            spellSlots={spellSlots}
            saveStatus={saveStatus}
            saveError={saveError}
            inventoryError={inventoryError}
            equipment={equipment}
            onBack={() => void leave(false)}
            onSwitchToFullView={() => setViewMode('full')}
            onRetrySave={retrySave}
            onAdjustHp={adjustHp}
            onOpenAbilityInfo={openAbilityInfo}
            onOpenInfo={setInfo}
            onOpenFreeRoll={(content, rollBonus) => setInfo({ ...content, rollBonus })}
            onAdjustFreeResource={adjustFreeResource}
            onAdjustFeatureUses={adjustFeatureUses}
            onToggleSpellPrepared={toggleSpellPrepared}
            onAdjustSpellSlot={adjustSpellSlot}
            onSetFullBodyImage={setFullBodyImage}
            onAddCatalogItem={addCatalogItem}
            onAddCustomItem={addCustomItem}
            onEditCustomItem={editCustomItem}
            onAdjustQuantity={adjustInventoryQuantity}
            onMoveOrStackItem={moveInventoryItem}
            onAdjustCapacity={adjustCapacity}
            onSetCurrency={setCurrency}
            onConsumeItem={consumeInventoryItem}
            onRemoveItem={removeInventoryItem}
          />
        </div>
        <EquipmentDialogs equipment={equipment} />
        <InfoPanel content={info} onClose={() => setInfo(null)}>
          {info?.rollBonus !== undefined && <FreeRollButton key={info.title} label={info.title} bonus={info.rollBonus} />}
        </InfoPanel>
      </main>
    )
  }

  return (
    <main className="sheet-shell">
      <div className="sheet-inner">
        <nav className="sheet-topbar" aria-label="Character sheet navigation">
          <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Back to characters"
            disabled={leaving} onClick={() => void leave(false)}>
            <span className="sheet-topbar-icon" aria-hidden="true">←</span>
            <span className="sheet-topbar-label">Characters</span>
          </button>
          <div className="sheet-topbar-right">
            <button
              type="button"
              className="sheet-btn sheet-topbar-icon-btn"
              aria-label="Short View"
              title="Short View"
              onClick={() => setViewMode('short')}
            >
              <span className="sheet-topbar-icon" aria-hidden="true">◫</span>
              <span className="sheet-topbar-label">Short View</span>
            </button>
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
                onClick={retrySave}
              >
                Save failed · Retry
              </button>
            )}
            <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Edit character"
              disabled={leaving} onClick={() => void leave(true)}>
              <span className="sheet-topbar-icon" aria-hidden="true">✎</span>
              <span className="sheet-topbar-label">Edit</span>
            </button>
            {!free && <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Short Rest" title="Short Rest" onClick={openShortRest}>
              <span className="sheet-topbar-icon" aria-hidden="true">☾</span>
              <span className="sheet-topbar-label">Short Rest</span>
            </button>}
            {!free && <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Long Rest" title="Long Rest" onClick={() => setRestModal('long')}>
              <span className="sheet-topbar-icon" aria-hidden="true">☀</span>
              <span className="sheet-topbar-label">Long Rest</span>
            </button>}
            {!free && character.level < maxLevel && (
              <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Level Up" title="Level Up" onClick={openLevelUp}>
                <span className="sheet-topbar-icon" aria-hidden="true">↑</span>
                <span className="sheet-topbar-label">Level Up</span>
              </button>
            )}
          </div>
        </nav>

        <header className="sheet-hero">
          <span className="sheet-portrait" aria-hidden="true">
            {character.portraitDataUrl ? (
              <img src={character.portraitDataUrl} alt="" />
            ) : (
              character.name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <div className="sheet-hero-meta">
            <h1 className="sheet-name">{character.name}</h1>
            <p className="sheet-subtitle">
              {free ? [
                `Level ${character.level}`, freeProfileLabel(character, 'speciesId'), freeProfileLabel(character, 'classId'),
              ].filter(Boolean).join(' ') + ' · Free' : <>
                Level {character.level} {species?.name ?? character.speciesId}{' '}
                {cls?.name ?? character.classId}
                {subclass ? ` · ${subclass.name}` : ''}
              </>}
            </p>
            <p className="sheet-xp">
              XP {character.experience.toLocaleString()}{!free && ` · Proficiency Bonus ${formatSigned(pb)}`}
            </p>
            {character.campaignName && !usesBaseRules && (
              <p className="sheet-xp">
                Campaign: {character.campaignName}
                {character.campaignVersion ? ` v${character.campaignVersion}` : ''}
              </p>
            )}
          </div>
        </header>

        <section className="sheet-combat" aria-label="Combat overview">
          <div className="sheet-hp-card">
            <div className="sheet-hp-head">
              <div>
                {free ? <button type="button" className="sheet-kicker free-stat-trigger" aria-label="Edit Hit Points"
                  onClick={() => setFreeSelection({ kind: 'hp' })}>Hit Points</button> : <span className="sheet-kicker">Hit Points</span>}
                <div className="sheet-hp-numbers">
                  <strong>{character.currentHp}</strong>
                  <span>/ {character.maxHp}</span>
                  {character.tempHp > 0 && (
                    <span className="sheet-temp-badge">+{character.tempHp} Temp</span>
                  )}
                </div>
              </div>
              <label className="sheet-temp-field" htmlFor="sheet-temp-hp">
                <span>Temp HP</span>
                <input
                  id="sheet-temp-hp"
                  type="number"
                  min={0}
                  value={character.tempHp}
                  onChange={(e) => setTempHp(e.target.value)}
                />
              </label>
            </div>

            <div className="sheet-hp-track" aria-hidden="true">
              <span className="sheet-hp-fill" style={{ transform: `scaleX(${hpShare})` }} />
            </div>

            <div className="sheet-hp-controls">
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 5"
                onClick={() => adjustHp(-5)}
              >
                −5
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 1"
                onClick={() => adjustHp(-1)}
              >
                −1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 1"
                onClick={() => adjustHp(1)}
              >
                +1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 5"
                onClick={() => adjustHp(5)}
              >
                +5
              </button>
              <div className="sheet-hp-custom">
                <input
                  type="number"
                  min={1}
                  aria-label="Custom HP amount"
                  placeholder="Amount"
                  value={hpInput}
                  onChange={(e) => setHpInput(e.target.value)}
                />
                <button
                  type="button"
                  className="sheet-chip-btn is-danger"
                  onClick={() => applyCustomHp('damage')}
                >
                  Damage
                </button>
                <button
                  type="button"
                  className="sheet-chip-btn is-heal"
                  onClick={() => applyCustomHp('heal')}
                >
                  Heal
                </button>
              </div>
            </div>
          </div>

          <div className="sheet-stat-tiles">
            {free ? (
              <>
                {([
                  ['armorClassOverride', 'Armor Class', 'ac'],
                  ['initiativeBonusOverride', 'Initiative', 'initiative'],
                  ['speedOverride', 'Speed', 'speed'],
                ] as const).map(([field, label, key]) => {
                  const value = freeStat(character[field], key)
                  return (
                    <button type="button" className="sheet-stat-tile free-stat-trigger" key={field}
                      onClick={() => setFreeSelection({ kind: 'combat', field })}>
                      <span className="sheet-kicker">{label}</span>
                      <strong>{value === null ? '—' : key === 'initiative' ? formatSigned(value) : value}</strong>
                    </button>
                  )
                })}
                <button type="button" className="sheet-stat-tile free-stat-trigger"
                  onClick={() => setFreeSelection({ kind: 'progress' })}>
                  <span className="sheet-kicker">Level</span>
                  <strong>{character.level}</strong>
                </button>
              </>
            ) : <>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Armor Class</span>
              <strong>{computedAc}</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Initiative</span>
              <strong>{formatSigned(computedInitiative)}</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Speed</span>
              <strong>{computedSpeed} ft</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Hit Dice</span>
              <strong>
                {hitDiceRemaining}/{character.level} d{cls?.hitDie ?? 8}
              </strong>
            </div>
            </>}
          </div>

          {!free && <div className="sheet-death-saves" aria-label="Death saving throws">
            <span className="sheet-kicker">Death Saves</span>
            <div className="sheet-death-row">
              <span>Successes</span>
              <div className="sheet-dots">
                {[0, 1, 2].map((index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Death save success ${index + 1}`}
                    aria-pressed={character.deathSavesSuccesses > index}
                    className={`sheet-dot${character.deathSavesSuccesses > index ? ' is-success' : ''}`}
                    onClick={() => toggleDeathSave('success', index)}
                  />
                ))}
              </div>
            </div>
            <div className="sheet-death-row">
              <span>Failures</span>
              <div className="sheet-dots">
                {[0, 1, 2].map((index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Death save failure ${index + 1}`}
                    aria-pressed={character.deathSavesFailures > index}
                    className={`sheet-dot${character.deathSavesFailures > index ? ' is-failure' : ''}`}
                    onClick={() => toggleDeathSave('failure', index)}
                  />
                ))}
              </div>
            </div>
          </div>}
        </section>

        <nav className="sheet-tabs" aria-label="Character sheet sections">
          <button
            type="button"
            className={`sheet-tab${activeTab === 'core' ? ' is-active' : ''}`}
            aria-current={activeTab === 'core' ? 'page' : undefined}
            onClick={() => setActiveTab('core')}
          >
            <span aria-hidden="true">◆</span>
            Core
          </button>
          {(free || canCastSpells) && (
            <button
              type="button"
              className={`sheet-tab${activeTab === 'spells' ? ' is-active' : ''}`}
              aria-current={activeTab === 'spells' ? 'page' : undefined}
              onClick={() => setActiveTab('spells')}
            >
              <span aria-hidden="true">✦</span>
              Spells
            </button>
          )}
          <button
            type="button"
            className={`sheet-tab${activeTab === 'gear' ? ' is-active' : ''}`}
            aria-current={activeTab === 'gear' ? 'page' : undefined}
            onClick={() => setActiveTab('gear')}
          >
            <span aria-hidden="true">▣</span>
            Gear
          </button>
          <button
            type="button"
            className={`sheet-tab${activeTab === 'details' ? ' is-active' : ''}`}
            aria-current={activeTab === 'details' ? 'page' : undefined}
            onClick={() => setActiveTab('details')}
          >
            <span aria-hidden="true">≡</span>
            Details
          </button>
        </nav>

        {activeTab === 'core' && (
        <section aria-label="Ability scores">
          <h2 className="sheet-section-title">Ability Scores</h2>
          <div className="sheet-abilities-grid">
            {ABILITY_IDS.map((ability) => {
              const score = abilities[ability]
              const mod = free ? free.abilityModifiers[ability] : abilityModifier(score)
              const bonuses = freeStatBonuses(freeItems, ability)
              return (
                <button
                  key={ability}
                  type="button"
                  className="sheet-ability-tile"
                  onClick={() => openAbilityInfo(ability)}
                  title={bonuses.map(({ name, value }) => `${formatSigned(value)} ${name}`).join(', ') || undefined}
                >
                  <span className="sheet-ability-code">{ability.toUpperCase()}</span>
                  <strong className="sheet-ability-mod">{mod === undefined ? '—' : formatSigned(mod)}</strong>
                  <span className="sheet-ability-score">{score}</span>
                </button>
              )
            })}
          </div>
        </section>
        )}

        {activeTab === 'core' && (
        <div className="sheet-columns">
          <section aria-label="Saving throws">
            <h2 className="sheet-section-title">Saving Throws</h2>
            <ul className="sheet-list">
              {ABILITY_IDS.map((ability) => {
                const proficient = !free && (cls?.savingThrows.includes(ability) ?? false)
                const bonus = free ? freeStat(free.savingThrows[ability] ?? null, 'savingThrows') : savingThrowBonus({
                  score: abilities[ability],
                  proficient,
                  level: character.level,
                  miscBonus: itemStats.bonuses.savingThrows,
                })
                return (
                  <li key={ability}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() =>
                        free ? setFreeSelection({ kind: 'savingThrow', ability }) : setInfo({
                          title: `${ABILITY_LABELS[ability]} Saving Throw`,
                          subtitle: proficient ? 'Proficient' : 'Not proficient',
                          description: ABILITY_DESCRIPTIONS[ability],
                          details: [
                            { label: 'Ability modifier', value: formatSigned(abilityModifier(abilities[ability])) },
                            { label: 'Proficiency bonus', value: proficient ? formatSigned(pb) : '+0' },
                            ...(itemStats.bonuses.savingThrows
                              ? [{ label: 'Item bonus', value: formatSigned(itemStats.bonuses.savingThrows) }]
                              : []),
                            { label: 'Total bonus', value: formatSigned(bonus ?? 0) },
                          ],
                        })
                      }
                    >
                      <span className={`sheet-prof-dot${proficient ? ' is-filled' : ''}`} aria-hidden="true" />
                      <span className="sheet-list-label">{ABILITY_LABELS[ability]}</span>
                      <strong className="sheet-list-bonus">{bonus === null ? '—' : formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-label="Skills">
            <h2 className="sheet-section-title">Skills</h2>
            <ul className="sheet-list">
              {SKILLS.map((skill) => {
                const record = character.skills.find((s) => s.skillId === skill.id)
                const proficiency = free ? 'none' : record?.proficiency ?? 'none'
                const customBonus = record?.customBonus ?? 0
                const bonus = free ? free.skillBonuses[skill.id] ?? null : skillBonus({
                  score: abilities[skill.ability],
                  proficiency,
                  level: character.level,
                  customBonus,
                })
                return (
                  <li key={skill.id}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() =>
                        free ? setFreeSelection({ kind: 'skill', id: skill.id }) : setInfo({
                          title: skill.name,
                          subtitle: `${ABILITY_LABELS[skill.ability]} skill`,
                          description: `Uses your ${ABILITY_LABELS[skill.ability]} modifier${
                            proficiency === 'expertise'
                              ? ' plus double your Proficiency Bonus (Expertise).'
                              : proficiency === 'proficient'
                                ? ' plus your Proficiency Bonus.'
                                : '.'
                          }`,
                          details: [
                            { label: 'Proficiency', value: proficiency },
                            { label: 'Ability modifier', value: formatSigned(abilityModifier(abilities[skill.ability])) },
                            { label: 'Total bonus', value: formatSigned(bonus ?? 0) },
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
                      <strong className="sheet-list-bonus">{bonus === null ? '—' : formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
        )}

        {activeTab === 'spells' && (free || canCastSpells) && (
          <section aria-label="Spellbook">
            <h2 className="sheet-section-title">Spellbook</h2>
            <div className="sheet-spell-summary">
              {free ? (
                <>
                  {(['spellSaveDc', 'spellAttack'] as const).map((field) => {
                    const value = freeStat(free[field], field)
                    return (
                      <button key={field} type="button" className="sheet-stat-tile free-stat-trigger"
                        onClick={() => setFreeSelection({ kind: 'spellStat', field })}>
                        <span className="sheet-kicker">{field === 'spellAttack' ? 'Spell Attack' : 'Spell Save DC'}</span>
                        <strong>{value === null ? '—' : field === 'spellAttack' ? formatSigned(value) : value}</strong>
                      </button>
                    )
                  })}
                </>
              ) : <>
              <div className="sheet-stat-tile">
                <span className="sheet-kicker">Spell Save DC</span>
                <strong>{spellSaveDC}</strong>
              </div>
              <div className="sheet-stat-tile">
                <span className="sheet-kicker">Spell Attack</span>
                <strong>{spellAttack !== null ? formatSigned(spellAttack) : '+0'}</strong>
              </div>
              {spellAbility && (
                <div className="sheet-stat-tile">
                  <span className="sheet-kicker">Spellcasting Ability</span>
                  <strong>{ABILITY_LABELS[spellAbility]}</strong>
                </div>
              )}
              </>}
            </div>

            {!free && <div className="sheet-spell-slots" aria-label="Spell slots">
              {spellSlots.map((maxSlots, levelIndex) => {
                const spent = character.spellSlotOverrides?.[String(levelIndex)] ?? 0
                const remaining = Math.max(0, maxSlots - spent)
                return (
                  <div className="sheet-spell-slot-row" key={levelIndex}>
                    <span>{levelIndex === 0 ? '1st-level' : `${levelIndex + 1}-level`} slots</span>
                    <div className="sheet-feature-uses">
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Restore ${levelIndex + 1}-level spell slot`}
                        disabled={spent <= 0}
                        onClick={() => adjustSpellSlot(levelIndex, -1)}
                      >
                        +
                      </button>
                      <span>{remaining}/{maxSlots}</span>
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Use ${levelIndex + 1}-level spell slot`}
                        disabled={remaining <= 0}
                        onClick={() => adjustSpellSlot(levelIndex, 1)}
                      >
                        −
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>}

            <label className="sheet-spell-add">
              <span>Add spell</span>
              <select
                aria-label="Add spell"
                defaultValue=""
                onChange={(event) => {
                  addSpell(event.target.value)
                  event.target.value = ''
                }}
              >
                <option value="">Choose a spell…</option>
                {SPELLS.filter(
                  (spell) => !character.spells.some((known) => known.spellId === spell.id),
                ).map((spell) => (
                  <option key={spell.id} value={spell.id}>
                    {spell.level === 0 ? 'Cantrip · ' : `Level ${spell.level} · `}{spell.name}
                  </option>
                ))}
              </select>
            </label>
            {free &&
              <button type="button" className="sheet-btn" onClick={() => setFreeSelection({ kind: 'spells' })}>Manage Spells</button>}

            {groupCharacterSpells(character.spells).map(({ level, spells }) => {
              const levelLabel = level === null ? 'Unleveled' : level === 0 ? 'Cantrips' : `Level ${level}`
              return (
                <div className="sheet-spell-level" key={level ?? 'unleveled'}>
                  <h3>{levelLabel}</h3>
                  <ul className="sheet-feature-list">
                    {spells.map(({ known, spell, catalog }) => (
                        <li className="sheet-spell-item" key={known.spellId}>
                          <button
                            type="button"
                            className="sheet-feature-main"
                            onClick={() =>
                              setInfo({
                                title: spell.name,
                                subtitle: [catalog?.school, level === 0 ? 'Cantrip' : levelLabel].filter(Boolean).join(' · '),
                                description: spell.description,
                                details: catalog ? [
                                  { label: 'Casting time', value: catalog.castingTime },
                                  { label: 'Range', value: catalog.range },
                                  { label: 'Components', value: catalog.components },
                                  { label: 'Duration', value: catalog.duration },
                                  ...(catalog.higherLevel
                                    ? [{ label: 'At higher levels', value: catalog.higherLevel }]
                                    : []),
                                ] : undefined,
                              })
                            }
                          >
                            <span className="sheet-feature-name">{spell.name}</span>
                            <span className="sheet-feature-source">
                              {known.custom ? 'Custom' : known.prepared ? 'Prepared' : 'Known'}
                              {catalog?.concentration ? ' · Concentration' : ''}
                              {catalog?.ritual ? ' · Ritual' : ''}
                            </span>
                          </button>
                          {!free && level !== null && level > 0 && (
                            <button
                              type="button"
                              className="sheet-chip-btn"
                              aria-label={`${known.prepared ? 'Unprepare' : 'Prepare'} ${spell.name}`}
                              aria-pressed={known.prepared}
                              onClick={() => toggleSpellPrepared(known.spellId)}
                            >
                              {known.prepared ? 'Prepared' : 'Prepare'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="sheet-chip-btn is-danger"
                            aria-label={`Remove ${spell.name}`}
                            onClick={() => removeSpell(known.spellId)}
                          >
                            ×
                          </button>
                        </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </section>
        )}

        {activeTab === 'gear' && (
          <section aria-label="Inventory and equipment">
          <h2 className="sheet-section-title">Inventory &amp; Equipment</h2>
          <EquipmentBar equipment={equipment} />
          <div className="equip-layout">
            <EquipmentDoll
              equipment={equipment}
              figure={
                <img
                  src={character.fullBodyImageDataUrl || DEFAULT_FULL_BODY_IMAGE}
                  alt=""
                  className="equip-figure"
                />
              }
            />
            <ExtraSlots equipment={equipment} />
          </div>
          <InventoryGrid
            character={character}
            inventoryError={inventoryError}
            equipment={equipment}
            onAddCatalogItem={addCatalogItem}
            onAddCustomItem={addCustomItem}
            onEditCustomItem={editCustomItem}
            onAdjustQuantity={adjustInventoryQuantity}
            onMoveOrStackItem={moveInventoryItem}
            onAdjustCapacity={adjustCapacity}
            onSetCurrency={setCurrency}
            onConsumeItem={consumeInventoryItem}
            onRemoveItem={removeInventoryItem}
          />

          </section>
        )}

        {activeTab === 'details' && (
          <section aria-label="Character details">
          <h2 className="sheet-section-title">Character Details</h2>
          <div className="sheet-details-grid">
            {(
              [
                ['Backstory', 'backstory'],
                ['Personality Traits', 'personalityTraits'],
                ['Ideals', 'ideals'],
                ['Bonds', 'bonds'],
                ['Flaws', 'flaws'],
                ['Appearance', 'appearance'],
                ['Additional Notes', 'additionalNotes'],
              ] as const
            ).map(([label, field]) => (
              <label className="sheet-detail-field" key={field}>
                <span>{label}</span>
                <textarea
                  aria-label={label}
                  rows={field === 'backstory' || field === 'additionalNotes' ? 5 : 3}
                  value={character.notes[field]}
                  onChange={(event) => setNote(field, event.target.value)}
                />
              </label>
            ))}
          </div>
          </section>
        )}

        {activeTab === 'core' && (
        <section aria-label="Abilities and features">
          <h2 className="sheet-section-title">Abilities &amp; Features</h2>
          {free && <button type="button" className="sheet-btn" onClick={() => setFreeSelection({ kind: 'abilities' })}>Manage Abilities</button>}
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
                      setInfo({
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
                        onClick={() => adjustFeatureUses(feature.id, -1)}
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
                        onClick={() => adjustFeatureUses(feature.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {activeTab === 'core' && free && (
          <section aria-label="Resources">
            <h2 className="sheet-section-title">Resources</h2>
            <button type="button" className="sheet-btn" onClick={() => setFreeSelection({ kind: 'resources' })}>Manage Resources</button>
            <ul className="sheet-feature-list">
              {free.resources.map((resource) => (
                <li key={resource.id} className="sheet-feature-item">
                  <span className="sheet-feature-name">{resource.name}</span>
                  <div className="sheet-feature-uses">
                    <button type="button" className="sheet-chip-btn" disabled={resource.current === 0}
                      aria-label={`Decrease ${resource.name}`} onClick={() => adjustFreeResource(resource.id, -1)}>−</button>
                    <span>{resource.current}/{resource.max}</span>
                    <button type="button" className="sheet-chip-btn" disabled={resource.current === resource.max}
                      aria-label={`Increase ${resource.name}`} onClick={() => adjustFreeResource(resource.id, 1)}>+</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {levelUpModal && (
        <div className="sheet-rest-backdrop" role="presentation">
          <section
            className="sheet-rest-modal sheet-level-up-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Level Up"
          >
            <div className="sheet-rest-head">
              <div>
                <span className="sheet-kicker">Level Up</span>
                <h2>Level {character.level + 1}</h2>
              </div>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Close level up"
                onClick={() => setLevelUpModal(false)}
              >
                ×
              </button>
            </div>

            <ul className="sheet-rest-preview">
              <li>
                HP gain: {hpGainForLevel({
                  hitDie: cls?.hitDie ?? 8,
                  conScore: character.abilityOverrides.con ?? character.abilities.con,
                })}
              </li>
              <li>Proficiency Bonus: {formatSigned(proficiencyBonus(character.level + 1))}</li>
              <li>Hit Dice: {character.level + 1} available</li>
            </ul>

            {[4, 8, 12, 16, 19].includes(character.level + 1) && (
              <div className="sheet-level-up-choices">
                <span className="sheet-kicker">Choose improvement</span>
                <label>
                  <input
                    type="radio"
                    name="level-up-choice"
                    checked={levelUpChoice === 'asi'}
                    onChange={() => setLevelUpChoice('asi')}
                  />
                  Ability Score Increase
                </label>
                {levelUpChoice === 'asi' && (
                  <div className="sheet-level-up-asi">
                    {[
                      ['First ability', levelUpAsiA, (value: AbilityId) => setLevelUpAsiA(value)],
                      ['Second ability', levelUpAsiB, (value: AbilityId) => setLevelUpAsiB(value)],
                    ].map(([label, value, setter]) => (
                      <label key={label as string}>
                        <span>{label as string}</span>
                        <select
                          aria-label={label as string}
                          value={value as AbilityId}
                          onChange={(event) => (setter as (value: AbilityId) => void)(event.target.value as AbilityId)}
                        >
                          {ABILITY_IDS.map((ability) => (
                            <option value={ability} key={ability}>
                              {ABILITY_LABELS[ability]} ({character.abilities[ability]})
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
                <label>
                  <input
                    type="radio"
                    name="level-up-choice"
                    checked={levelUpChoice === 'feat'}
                    onChange={() => setLevelUpChoice('feat')}
                  />
                  Take a feat
                </label>
                {levelUpChoice === 'feat' && (
                  <label className="sheet-level-up-feat">
                    <span>Feat</span>
                    <select
                      aria-label="Level up feat"
                      value={levelUpFeatId}
                      onChange={(event) => setLevelUpFeatId(event.target.value)}
                    >
                      {FEATS.map((feat) => (
                        <option value={feat.id} key={feat.id}>
                          {feat.name}
                        </option>
                      ))}
                    </select>
                    {getFeat(levelUpFeatId) && (
                      <small>{getFeat(levelUpFeatId)?.description}</small>
                    )}
                  </label>
                )}
              </div>
            )}

            {canCastSpells && (
              <label className="sheet-level-up-feat">
                <span>Optional new spell</span>
                <select
                  aria-label="Level up spell"
                  value={levelUpSpellId}
                  onChange={(event) => setLevelUpSpellId(event.target.value)}
                >
                  <option value="">No spell</option>
                  {SPELLS.filter(
                    (spell) => !character.spells.some((known) => known.spellId === spell.id),
                  ).map((spell) => (
                    <option value={spell.id} key={spell.id}>
                      {spell.level === 0 ? 'Cantrip · ' : `Level ${spell.level} · `}{spell.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmLevelUp}>
              Confirm Level Up
            </button>
          </section>
        </div>
      )}

      {restModal && (
        <div className="sheet-rest-backdrop" role="presentation">
          <section
            className="sheet-rest-modal"
            role="dialog"
            aria-modal="true"
            aria-label={restModal === 'short' ? 'Short Rest' : 'Long Rest'}
          >
            <div className="sheet-rest-head">
              <div>
                <span className="sheet-kicker">Rest</span>
                <h2>{restModal === 'short' ? 'Short Rest' : 'Long Rest'}</h2>
              </div>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Close rest preview"
                onClick={() => setRestModal(null)}
              >
                ×
              </button>
            </div>

            {restModal === 'short' ? (
              <>
                <label className="sheet-rest-dice">
                  <span>Hit Dice to spend</span>
                  <input
                    type="number"
                    min={0}
                    max={hitDiceRemaining}
                    value={hitDiceToSpend}
                    onChange={(event) => {
                      const parsed = Number.parseInt(event.target.value, 10)
                      setHitDiceToSpend(
                        Number.isNaN(parsed)
                          ? 0
                          : Math.min(hitDiceRemaining, Math.max(0, parsed)),
                      )
                    }}
                  />
                </label>
                <ul className="sheet-rest-preview">
                  {(() => {
                    const hitDie = cls?.hitDie ?? 8
                    const healingPerDie = Math.max(1, averageHitDie(hitDie) + abilityModifier(abilities.con))
                    return (
                      <>
                        <li>HP recovery: up to {hitDiceToSpend * healingPerDie}</li>
                        <li>Hit Dice spent: {hitDiceToSpend}</li>
                        <li>
                          Restored features:{' '}
                          {character.features.filter((feature) => feature.recharge === 'short').length > 0
                            ? character.features
                                .filter((feature) => feature.recharge === 'short')
                                .map((feature) => feature.name)
                                .join(', ')
                            : 'None'}
                        </li>
                      </>
                    )
                  })()}
                </ul>
                <button
                  type="button"
                  className="sheet-btn sheet-rest-confirm"
                  onClick={confirmShortRest}
                >
                  Take Short Rest
                </button>
              </>
            ) : (
              <>
                <ul className="sheet-rest-preview">
                  <li>HP restored to {character.maxHp}</li>
                  <li>Temporary HP removed</li>
                  <li>All spent Hit Dice restored</li>
                  <li>Spell slots restored</li>
                  <li>Short Rest and Long Rest features restored</li>
                  <li>Death saving throws cleared</li>
                </ul>
                <button
                  type="button"
                  className="sheet-btn sheet-rest-confirm"
                  onClick={confirmLongRest}
                >
                  Take Long Rest
                </button>
              </>
            )}
          </section>
        </div>
      )}

      <EquipmentDialogs equipment={equipment} />
      <InfoPanel content={info} onClose={() => setInfo(null)} />
      {freeSelection && <FreeSheetPanel
        key={JSON.stringify(freeSelection)}
        selection={freeSelection} character={character} characterClass={cls}
        updateCharacter={updateCharacter} onClose={() => setFreeSelection(null)}
      />}
    </main>
  )
}
