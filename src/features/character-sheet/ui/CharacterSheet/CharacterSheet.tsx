import { isAbilityImprovementLevel, levelUpCharacter } from '../../rules/levelUp'
import { SheetLayout } from './SheetLayout'
import { useState } from 'react'
import {
  CLASSES,
  getClass,
  getSpecies,
  getSubclassesForClass,
  SPECIES,
  SPELLS,
} from '../../compendium'
import { FEATS, getFeat } from '../../compendium/feats'
import {
  ABILITY_IDS,
  createFreeCharacterData,
  type AbilityId,
  type CharacterRecord,
} from '../../domain/character'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import { equipmentStats } from '../../domain/equipmentStats'
import { availableCompactFeatures, compactAllowsOtherFeats, compactFeatCategory, compactSpellcasting } from '../../domain/compactProgression'
import { getFeature } from '../../compendium/compactLibrary'
import { characterResources, hasConfiguredHp, isAbilityAssigned } from '../../domain/characterProfile'
import { useCharacterSheet } from '../../hooks/useCharacterSheet'
import {
  abilityModifier,
  applyLongRest,
  applyDamage,
  applyHealing,
  applyShortRest,
  armorClass,
  averageHitDie,
  proficiencyBonus,
  spellAttackBonus,
  spellSaveDc,
} from '../../rules/engine'
import type { CharacterRepository } from '../../services/characterRepository'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import { EquipmentDialogs } from '../Equipment/EquipmentDialogs'
import { useEquipment } from '../Equipment/useEquipment'
import { InfoPanel } from '../InfoPanel/InfoPanel'
import { useI18n } from '../../i18n/useI18n'
import { useCharacterInventory } from '../Inventory/useCharacterInventory'
import { FreeSheetPanel, type FreeSheetSelection } from './FreeSheetPanel'
import { DND_2024_PRESET, dnd2024SuggestedSpellIds } from '../../compendium/dnd2024Preset'
import { restoreAllUses, restoredNames, restoreElements } from '../../domain/characterElements'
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

export function CharacterSheet({
  character: initialCharacter,
  editProfileOnOpen = false,
  campaignRules,
  repository,
  onBack,
  onSaved,
}: CharacterSheetProps) {
  const { m, locale } = useI18n()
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
  const [freeSelection, setFreeSelection] = useState<FreeSheetSelection | null>(editProfileOnOpen ? { kind: 'profile' } : null)
  const [leaving, setLeaving] = useState(false)
  const [restModal, setRestModal] = useState<'choose' | 'short' | 'long' | null>(null)
  const [hitDiceToSpend, setHitDiceToSpend] = useState(1)
  const [levelUpModal, setLevelUpModal] = useState(false)
  const [levelUpChoice, setLevelUpChoice] = useState<'asi' | 'feat'>('asi')
  const [levelUpAsiA, setLevelUpAsiA] = useState<AbilityId>('str')
  const [levelUpAsiB, setLevelUpAsiB] = useState<AbilityId>('str')
  const [levelUpFeatId, setLevelUpFeatId] = useState(FEATS[0]?.id ?? '')
  const [levelUpSpellId, setLevelUpSpellId] = useState('')
  const [levelUpSubclassId, setLevelUpSubclassId] = useState('')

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
  const abilityCap = campaignRules?.abilityCap ?? 20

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
  const hitDiceRemaining = Math.max(0, character.level - character.hitDiceUsed)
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
  const levelUpFeatCategory = compactFeatCategory(character.classId, character.level + 1)
  const recommendedLevelUpFeats = FEATS.filter((feat) => !levelUpFeatCategory || feat.category === levelUpFeatCategory)
  const otherLevelUpFeats = compactAllowsOtherFeats(character.classId, character.level + 1)
    ? FEATS.filter((feat) => levelUpFeatCategory && feat.category !== levelUpFeatCategory) : []
  const levelUpFeats = [...recommendedLevelUpFeats, ...otherLevelUpFeats]
  const suggestedSpellIds = dnd2024SuggestedSpellIds(character.classId)
  const levelUpSpells = DND_2024_PRESET.items.filter((item) =>
    item.category === 'spell' && suggestedSpellIds.has(item.id) &&
    !character.spells.some((known) => known.spellId === item.id) &&
    (DND_2024_PRESET.classRecommendationEligible?.(
      item, { classId: character.classId, level: character.level + 1 },
    ) ?? true))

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

  const openShortRest = () => {
    setHitDiceToSpend(Math.min(1, hitDiceRemaining))
    setRestModal('short')
  }

  const healingPerDie = Math.max(1, averageHitDie(cls?.hitDie ?? 8) + abilityModifier(abilities.con))
  const { short: shortRest, long: longRest } = DND_2024_PRESET.restEvents
  const restEvents = restModal === 'long' ? [shortRest, longRest] : [shortRest]
  const restNames = restoredNames(character, restEvents, DND_2024_PRESET)
  const confirmFreeRest = () => {
    updateCharacter((current) => restoreAllUses(current, restEvents, DND_2024_PRESET))
    setRestModal(null)
  }
  const confirmShortRest = () => {
    updateCharacter((current) =>
      restoreElements(applyShortRest(current, {
        hitDiceToSpend,
        healingAmount: hitDiceToSpend * healingPerDie,
      }), [shortRest]),
    )
    setRestModal(null)
  }

  const confirmLongRest = () => {
    updateCharacter((current) => restoreElements(applyLongRest(current), [shortRest, longRest]))
    setRestModal(null)
  }

  const openLevelUp = () => {
    if (character.level >= maxLevel) return
    setLevelUpChoice(isAbilityImprovementLevel(character.classId, character.level + 1) ? 'asi' : 'feat')
    setLevelUpAsiA('str')
    setLevelUpAsiB('str')
    setLevelUpFeatId(levelUpFeats.find((feat) => !character.features.some((feature) => feature.id === feat.id))?.id ?? '')
    setLevelUpSpellId('')
    setLevelUpSubclassId('')
    setLevelUpModal(true)
  }

  const levelUp = (current: CharacterRecord) => levelUpCharacter(current, {
    hitDie: cls?.hitDie ?? 8, maximumHp: campaignRules?.hpPerLevel === 'maximum', abilityCap,
    levelUpChoice, levelUpAsiA, levelUpAsiB, levelUpFeatId, levelUpSpellId, levelUpSubclassId,
  })

  const confirmLevelUp = () => {
    updateCharacter(levelUp)
    setLevelUpModal(false)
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
      <button className="sheet-btn" onClick={() => { setFreeSelection(null); openLevelUp() }}>Level Up</button> : null}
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
          onRest={() => setRestModal('choose')}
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
      {restModal === 'choose' && <InfoPanel content={{ title: m.rest, description: '' }} onClose={() => setRestModal(null)}>
        {!free && <p>{m.hitDiceLine(hitDiceRemaining, character.level, cls?.hitDie ?? 8)}</p>}
        <button className="sheet-btn" onClick={openShortRest}>{m.shortRest}</button>
        <button className="sheet-btn" onClick={() => setRestModal('long')}>{m.longRest}</button>
      </InfoPanel>}
      {levelUpModal && (
        <InfoPanel content={{ title: "Level Up", description: "Level " + (character.level + 1) }} onClose={() => setLevelUpModal(false)}>
            <p>{character.automationMode === 'manual'
              ? 'Manual mode: HP, ability scores and features are not changed automatically.'
              : 'Automatic mode: the confirmed level-up applies standard changes.'}</p>
            <ul className="sheet-rest-preview">
              <li>
                HP gain: {levelUp(character).maxHp - character.maxHp}
              </li>
              <li>Proficiency Bonus: {formatSigned(proficiencyBonus(character.level + 1))}</li>
              <li>Hit Dice: {hitDiceRemaining + 1} available</li>
            </ul>
            {character.automationMode === 'manual' && <p>
              {locale === 'ru' ? 'Ручной режим: измените ОЗ и характеристики и добавьте предложенные способности самостоятельно.'
                : 'Manual mode: adjust HP and ability scores and add the suggested features yourself.'}
            </p>}

            {!character.subclassId && getSubclassesForClass(character.classId).some((subclass) =>
              subclass.selectionLevel <= character.level + 1) && <label className="sheet-level-up-feat">
              <span>Subclass</span>
              <select aria-label="Level up subclass" value={levelUpSubclassId}
                onChange={(event) => setLevelUpSubclassId(event.target.value)}>
                <option value="">Choose later</option>
                {getSubclassesForClass(character.classId).filter((subclass) => subclass.selectionLevel <= character.level + 1)
                  .map((subclass) => <option value={subclass.id} key={subclass.id}>{subclass.name}</option>)}
              </select>
            </label>}
            <ul className="sheet-rest-preview">
              {availableCompactFeatures(character.classId, character.level + 1, character.subclassId ?? levelUpSubclassId)
                .filter((feature) => feature.level === character.level + 1 ||
                  (feature.source === 'subclass' && !character.subclassId && Boolean(levelUpSubclassId)))
                .map((feature) => <li key={feature.id}>{getFeature(feature.id)?.name.ru}</li>)}
            </ul>
            {isAbilityImprovementLevel(character.classId, character.level + 1) && (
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
                      <optgroup label={locale === 'ru' ? 'Рекомендуемая категория' : 'Recommended category'}>
                        {recommendedLevelUpFeats.map((feat) => (
                          <option value={feat.id} key={feat.id}
                            disabled={character.features.some((feature) => feature.id === feat.id)}>{feat.name}</option>
                        ))}
                      </optgroup>
                      {otherLevelUpFeats.length > 0 && <optgroup label={locale === 'ru' ? 'Другие черты' : 'Other feats'}>
                        {otherLevelUpFeats.map((feat) => (
                          <option value={feat.id} key={feat.id}
                            disabled={character.features.some((feature) => feature.id === feat.id)}>{feat.name}</option>
                        ))}
                      </optgroup>}
                    </select>
                    <small>{locale === 'ru' ? 'Проверьте требования черты с мастером: автоматически они не проверяются.'
                      : 'Check feat prerequisites with your table; they are not validated automatically.'}</small>
                    <small>{locale === 'ru' ? 'В этом окне нельзя повторно выбрать черту, уже записанную в листе.'
                      : 'Feats already on the sheet cannot be selected again in this flow.'}</small>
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
                  {SPELLS.filter((spell) => levelUpSpells.some((item) => item.id === spell.id)).map((spell) => (
                    <option value={spell.id} key={spell.id}>
                      {spell.level === 0 ? 'Cantrip · ' : `Level ${spell.level} · `}{spell.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmLevelUp}
              disabled={isAbilityImprovementLevel(character.classId, character.level + 1) && levelUpChoice === 'feat' &&
                (!levelUpFeatId || character.features.some((feature) => feature.id === levelUpFeatId))}>
              Confirm Level Up
            </button>
        </InfoPanel>
      )}

      {(restModal === 'short' || restModal === 'long') && (
        <InfoPanel content={{ title: restModal === "short" ? m.shortRest : m.longRest, description: "" }} onClose={() => setRestModal(null)}>
            {free ? (
              <>
                <p>{m.usesOnlyRest}</p>
                <p>{m.restoredFeatures} {restNames.length > 0 ? restNames.join(', ') : m.none}</p>
                <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmFreeRest}>
                  {restModal === 'short' ? m.takeShortRest : m.takeLongRest}
                </button>
              </>
            ) : restModal === "short" ? (
              <>
                <label className="sheet-rest-dice">
                  <span>{m.hitDiceToSpend}</span>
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
                  <li>{m.hpRecovery(hitDiceToSpend * healingPerDie)}</li>
                  <li>{m.hitDiceSpent(hitDiceToSpend)}</li>
                  <li>
                    {m.restoredFeatures}{' '}
                    {restNames.length > 0 ? restNames.join(', ') : m.none}
                  </li>
                </ul>
                <button
                  type="button"
                  className="sheet-btn sheet-rest-confirm"
                  onClick={confirmShortRest}
                >
                  {m.takeShortRest}
                </button>
              </>
            ) : (
              <>
                <ul className="sheet-rest-preview">
                  <li>{m.hpRestoredTo(character.maxHp)}</li>
                  <li>{m.tempHpRemoved}</li>
                  <li>{m.hitDiceRestored}</li>
                  <li>{m.slotsRestored}</li>
                  <li>{m.restFeaturesRestored}</li>
                  <li>{m.deathSavesCleared}</li>
                </ul>
                <button
                  type="button"
                  className="sheet-btn sheet-rest-confirm"
                  onClick={confirmLongRest}
                >
                  {m.takeLongRest}
                </button>
              </>
            )}
        </InfoPanel>
      )}

      <EquipmentDialogs equipment={equipment} />
      {editor}
    </main>
  )
}
