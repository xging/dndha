import { SheetLayout } from './SheetLayout'
import { useState } from 'react'
import {
  CLASSES,
  getClass,
  getSpecies,
  SPECIES,
} from '../../compendium'
import {
  ABILITY_IDS,
  createFreeCharacterData,
  type CharacterRecord,
} from '../../domain/character'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import { equipmentStats } from '../../domain/equipmentStats'
import { compactSpellcasting } from '../../domain/compactProgression'
import { characterResources, hasConfiguredHp, isAbilityAssigned } from '../../domain/characterProfile'
import { useCharacterSheet } from '../../hooks/useCharacterSheet'
import {
  applyDamage,
  applyHealing,
  armorClass,
  spellAttackBonus,
  spellSaveDc,
} from '../../rules/engine'
import type { CharacterRepository } from '../../services/characterRepository'
import { EquipmentDialogs } from '../Equipment/EquipmentDialogs'
import { useEquipment } from '../Equipment/useEquipment'
import { useCharacterInventory } from '../Inventory/useCharacterInventory'
import { FreeSheetPanel } from './FreeSheetPanel'
import type { SheetEditorSelection } from './SheetEditorSelection'
import { RestDialog } from './RestDialog'
import { LevelUpDialog } from './LevelUpDialog'
import './FreeCharacterControls.css'
import './CharacterSheet.css'

export type CharacterSheetProps = {
  character: CharacterRecord
  editProfileOnOpen?: boolean
  campaignRules?: ResolvedCampaignRules | null
  repository: CharacterRepository
  onBack: () => void
  onSaved?: (saved: CharacterRecord) => void
}

export const CharacterSheet = ({
  character: initialCharacter,
  editProfileOnOpen = false,
  campaignRules,
  repository,
  onBack,
  onSaved,
}: CharacterSheetProps) => {
  const { character, saveStatus, saveError, updateCharacter, retrySave, flushSave } = useCharacterSheet(
    initialCharacter,
    repository,
    onSaved,
  )
  const {
    inventoryError, addCatalogItem, addCustomItem, editCustomItem, adjustInventoryQuantity,
    moveInventoryItem, adjustCapacity, setCurrency, consumeInventoryItem, removeInventoryItem,
  } = useCharacterInventory(updateCharacter)
  const [hpInput, setHpInput] = useState('')
  const [freeSelection, setFreeSelection] = useState<SheetEditorSelection | null>(editProfileOnOpen ? { kind: 'profile' } : null)
  const [leaving, setLeaving] = useState(false)
  const [restOpen, setRestOpen] = useState(false)
  const [levelUpOpen, setLevelUpOpen] = useState(false)

  const species =
    campaignRules?.species.find((entry) => entry.id === character.speciesId) ??
    getSpecies(character.speciesId)
  const cls =
    campaignRules?.classes.find((entry) => entry.id === character.classId) ??
    getClass(character.classId)
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const itemStats = equipmentStats(character)
  const abilities = free ? Object.fromEntries(ABILITY_IDS.map((ability) => [
    ability, character.abilities[ability] + (itemStats.bonuses[ability] ?? 0),
  ])) as CharacterRecord['abilities'] : itemStats.abilities
  const equipment = useEquipment({
    character,
    updateCharacter,
    classes: campaignRules?.classes ?? CLASSES,
    species: campaignRules?.species ?? SPECIES,
  })
  const maxLevel = campaignRules?.maxLevel ?? 20

  const dexterityAssigned = isAbilityAssigned(character, 'dex')
  const hpConfigured = hasConfiguredHp(character)
  const computedAc =
    character.armorClassOverride ??
    (dexterityAssigned ? armorClass({
      dexScore: abilities.dex,
      armor: itemStats.armor,
      shieldBonus: itemStats.shieldBonus,
      miscBonus: itemStats.bonuses.ac,
    }) : null)

  const computedSpeed =
    character.speedOverride ?? (!character.setup ? Math.max(0, (species?.speed ?? 30) + (itemStats.bonuses.speed ?? 0)) : null)
  const canCastSpells = cls?.spellcasting !== undefined && cls.spellcasting !== 'none'
  const spellAbility = cls?.spellcastingAbility
  const spellAbilityScore = spellAbility ? abilities[spellAbility] : 10
  const hasSpellScore = spellAbility && isAbilityAssigned(character, spellAbility)
  const spellSaveDC = character.spellSaveDcOverride ??
    (canCastSpells && hasSpellScore
    ? spellSaveDc({ castingAbilityScore: spellAbilityScore, level: character.level }) +
      (itemStats.bonuses.spellSaveDc ?? 0)
    : null)
  const spellAttack = character.spellAttackOverride ??
    (canCastSpells && hasSpellScore
    ? spellAttackBonus({ castingAbilityScore: spellAbilityScore, level: character.level }) +
      (itemStats.bonuses.spellAttack ?? 0)
    : null)
  const casting = !free && canCastSpells ? compactSpellcasting(character.classId, character.level) : undefined
  const spellSlots = character.spellSlotCapacity ?? (casting && !casting.pactSlotLevel ? casting.slots : [])
  const leave = async () => {
    if (leaving) return
    setLeaving(true)
    const saved = await flushSave()
    setLeaving(false)
    if (saved) onBack()
  }

  const consumeItem = (id: string) => {
    const catalogId = character.inventory.find((item) => item.id === id)?.catalogItemId
    if (!free && !hpConfigured && (catalogId === 'potion-of-healing' || catalogId === 'potion-of-greater-healing')) {
      setFreeSelection({ kind: 'hp' })
      return
    }
    consumeInventoryItem(id)
  }

  const adjustHp = (delta: number) => {
    if (!hpConfigured) {
      setFreeSelection({ kind: 'hp' })
      return
    }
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
    const resources = characterResources(current).map((resource) => resource.id === id ? {
      ...resource, current: Math.min(resource.max, Math.max(0, resource.current + delta)),
    } : resource)
    return current.free ? { ...current, free: { ...current.free, resources } } : { ...current, resources }
  })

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

  const setPhoto = (dataUrl: string | null) => {
    updateCharacter((current) => {
      const next = { ...current, portraitDataUrl: dataUrl }
      delete next.fullBodyImageDataUrl
      return next
    })
  }

  const canLevelUp = !free && hpConfigured && cls && character.level < maxLevel &&
    ABILITY_IDS.every(id => isAbilityAssigned(character, id))

  const editor = freeSelection && <FreeSheetPanel
    key={JSON.stringify(freeSelection)}
    selection={freeSelection} character={character} characterClass={cls} campaignRules={campaignRules}
    spellSlots={spellSlots} spellSaveDC={spellSaveDC} spellAttack={spellAttack} spellAbility={spellAbility}
    flushSave={flushSave} saveError={saveError}
    extraControls={freeSelection.kind === 'hp' && hpConfigured ? <>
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
    </> : freeSelection.kind === 'progress' && canLevelUp ?
      <button className="sheet-btn" onClick={() => { setFreeSelection(null); setLevelUpOpen(true) }}>Level Up</button> : null}
    updateCharacter={updateCharacter} onClose={() => setFreeSelection(null)}
    onNavigate={setFreeSelection} onAdjustSpellSlot={adjustSpellSlot} onAdjustFeatureUses={adjustFeatureUses}
  />

  return (
    <main className="sheet-shell character-shell">
      <div className="sheet-inner">
        <SheetLayout
          character={character}
          abilities={abilities}
          computedAc={computedAc}
          computedSpeed={computedSpeed}
          saveStatus={saveStatus}
          saveError={saveError}
          inventoryError={inventoryError}
          equipment={equipment}
          onBack={() => void leave()}
          onRest={() => setRestOpen(true)}
          cls={cls}
          species={species}
          showCampaign={!usesBaseRules}
          updateCharacter={updateCharacter}
          onRetrySave={retrySave}
          onAdjustHp={adjustHp}
          onOpenEditor={setFreeSelection}
          savingThrowItemBonus={itemStats.bonuses.savingThrows}
          onAdjustFreeResource={adjustFreeResource}
          onSetPhoto={setPhoto}
          onAddCatalogItem={addCatalogItem}
          onAddCustomItem={addCustomItem}
          onEditCustomItem={editCustomItem}
          onAdjustQuantity={adjustInventoryQuantity}
          onMoveOrStackItem={moveInventoryItem}
          onAdjustCapacity={adjustCapacity}
          onSetCurrency={setCurrency}
          onConsumeItem={consumeItem}
          onRemoveItem={removeInventoryItem}
        />
      </div>
      <RestDialog open={restOpen} character={character} characterClass={cls} constitution={abilities.con}
        updateCharacter={updateCharacter} onClose={() => setRestOpen(false)} />
      {levelUpOpen && <LevelUpDialog character={character} characterClass={cls} campaignRules={campaignRules}
        onConfirm={updateCharacter} onClose={() => setLevelUpOpen(false)} />}

      <EquipmentDialogs equipment={equipment} />
      {editor}
    </main>
  )
}
