import { useState } from 'react'
import {
  getClass,
  getItem,
  getSpecies,
  getSpell,
  getSubclass,
  SPELLS,
  SKILLS,
} from '../../compendium'
import { FEATS, getFeat } from '../../compendium/feats'
import {
  ABILITY_IDS,
  type AbilityId,
  type CharacterRecord,
  type EquipmentRecord,
} from '../../domain/character'
import {
  BASE_CAMPAIGN_PACK,
  BASE_CAMPAIGN_PACK_ID,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import {
  armorSpecFor,
  customEquipSlot,
  placeInEquipment,
  removeFromEquipment,
  shieldBonusFor,
} from '../../domain/equipment'
import { useCharacterSheet } from '../../hooks/useCharacterSheet'
import {
  abilityModifier,
  applyLongRest,
  applyDamage,
  applyHealing,
  applyShortRest,
  armorClass,
  averageHitDie,
  effectiveAbilities,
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
import { CharacterShortView } from '../CharacterShortView/CharacterShortView'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import {
  canStackItems,
  customItemRecordFields,
  type CustomItemInput,
} from '../Inventory/customItem'
import { InventoryGrid } from '../Inventory/InventoryGrid'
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
  const { character, saveStatus, saveError, updateCharacter, retrySave } = useCharacterSheet(
    initialCharacter,
    repository,
    onSaved,
  )
  const [viewMode, setViewMode] = useState<'short' | 'full'>(initialViewMode)
  const [hpInput, setHpInput] = useState('')
  const [info, setInfo] = useState<InfoPanelContent | null>(null)
  const [equipmentError, setEquipmentError] = useState<string | null>(null)
  const [inventoryError, setInventoryError] = useState<string | null>(null)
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
  const abilities = effectiveAbilities(character)
  const pb = proficiencyBonus(character.level)
  const maxLevel = campaignRules?.maxLevel ?? 20
  const abilityCap = campaignRules?.abilityCap ?? 20

  const equippedArmorItem = character.equipment.armorItemInstanceId
    ? character.inventory.find((i) => i.id === character.equipment.armorItemInstanceId)
    : undefined
  const armorCatalog = equippedArmorItem?.catalogItemId
    ? getItem(equippedArmorItem.catalogItemId)
    : undefined
  const equippedShieldItem = character.equipment.shieldItemInstanceId
    ? character.inventory.find((i) => i.id === character.equipment.shieldItemInstanceId)
    : undefined

  const computedAc =
    character.armorClassOverride ??
    armorClass({
      dexScore: abilities.dex,
      armor: armorSpecFor(equippedArmorItem, armorCatalog),
      shieldBonus: shieldBonusFor(equippedShieldItem),
    })

  const computedInitiative =
    character.initiativeBonusOverride ?? initiativeBonus({ dexScore: abilities.dex })
  const computedSpeed = character.speedOverride ?? species?.speed ?? 30
  const hitDiceRemaining = Math.max(0, character.level - character.hitDiceUsed)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0
  const canCastSpells = cls?.spellcasting !== undefined && cls.spellcasting !== 'none'
  const spellAbility = cls?.spellcastingAbility
  const spellAbilityScore = spellAbility ? abilities[spellAbility] : 10
  const spellSaveDC = canCastSpells
    ? spellSaveDc({ castingAbilityScore: spellAbilityScore, level: character.level })
    : null
  const spellAttack = canCastSpells
    ? spellAttackBonus({ castingAbilityScore: spellAbilityScore, level: character.level })
    : null
  const spellSlots = canCastSpells
    ? spellSlotsForLevel(character.level, cls?.spellcasting ?? 'none')
    : []

  const adjustHp = (delta: number) => {
    updateCharacter((current) => {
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

  const createInventoryId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  // An imported pack may reuse the base id, so the id alone does not mean unmodified rules.
  const usesBaseRules =
    character.campaignId === BASE_CAMPAIGN_PACK_ID &&
    (campaignRules?.pack ?? BASE_CAMPAIGN_PACK) === BASE_CAMPAIGN_PACK

  const addCatalogItem = (catalogItemId: string) => {
    const item = getItem(catalogItemId)
    if (!item) return
    updateCharacter((current) => {
      const occupied = new Set(
        current.inventory
          .map((inventoryItem) => inventoryItem.slotIndex)
          .filter((slotIndex): slotIndex is number => slotIndex !== null),
      )
      const slotIndex = Array.from({ length: current.inventoryCapacitySlots }, (_, index) => index).find(
        (index) => !occupied.has(index),
      )
      if (slotIndex === undefined) {
        setInventoryError('Inventory is full. Increase capacity or remove an item.')
        return current
      }
      setInventoryError(null)
      return {
        ...current,
        inventory: [
          ...current.inventory,
          {
            id: createInventoryId(),
            catalogItemId,
            customName: null,
            description: null,
            quantity: 1,
            slotIndex,
          },
        ],
      }
    })
  }

  const addCustomItem = (input: CustomItemInput) => {
    if (!input.name.trim()) return
    updateCharacter((current) => {
      const occupied = new Set(
        current.inventory
          .map((inventoryItem) => inventoryItem.slotIndex)
          .filter((slotIndex): slotIndex is number => slotIndex !== null),
      )
      const slotIndex = Array.from({ length: current.inventoryCapacitySlots }, (_, index) => index).find(
        (index) => !occupied.has(index),
      )
      if (slotIndex === undefined) {
        setInventoryError('Inventory is full. Increase capacity or remove an item.')
        return current
      }
      setInventoryError(null)
      return {
        ...current,
        inventory: [
          ...current.inventory,
          {
            id: createInventoryId(),
            catalogItemId: null,
            ...customItemRecordFields(input),
            slotIndex,
          },
        ],
      }
    })
  }

  const editCustomItem = (itemId: string, updates: CustomItemInput) => {
    updateCharacter((current) => {
      const slotFor = (type: CustomItemInput['equipType'] | undefined) =>
        type ? customEquipSlot(type) : null
      const previous = current.inventory.find((item) => item.id === itemId)
      // A new type may belong in another slot, so the item cannot stay where it was.
      const changesSlot = slotFor(previous?.customEquipType) !== slotFor(updates.equipType)
      return {
        ...current,
        equipment: changesSlot
          ? removeFromEquipment(current.equipment, itemId)
          : current.equipment,
        inventory: current.inventory.map((item) =>
          item.id === itemId ? { ...item, ...customItemRecordFields(updates) } : item,
        ),
      }
    })
  }

  const setFullBodyImage = (dataUrl: string | null) => {
    updateCharacter((current) => ({
      ...current,
      fullBodyImageDataUrl: dataUrl,
    }))
  }

  const adjustInventoryQuantity = (itemId: string, delta: number) => {
    updateCharacter((current) => {
      const inventory = current.inventory
        .map((item) =>
          item.id === itemId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item,
        )
        .filter((item) => item.quantity > 0)
      return {
        ...current,
        equipment: inventory.some((item) => item.id === itemId)
          ? current.equipment
          : removeFromEquipment(current.equipment, itemId),
        inventory,
      }
    })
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

  const removeInventoryItem = (itemId: string) => {
    updateCharacter((current) => ({
      ...current,
      equipment: removeFromEquipment(current.equipment, itemId),
      inventory: current.inventory.filter((item) => item.id !== itemId),
    }))
  }

  const moveInventoryItem = (itemId: string, targetSlot: number) => {
    updateCharacter((current) => {
      if (targetSlot < 0 || targetSlot >= current.inventoryCapacitySlots) return current
      const sourceItem = current.inventory.find((item) => item.id === itemId)
      if (!sourceItem || sourceItem.slotIndex === targetSlot) return current
      const targetItem = current.inventory.find((item) => item.slotIndex === targetSlot)

      const canStack =
        targetItem !== undefined &&
        targetItem.id !== sourceItem.id &&
        canStackItems(sourceItem, targetItem)

      if (canStack && targetItem) {
        return {
          ...current,
          equipment: removeFromEquipment(current.equipment, sourceItem.id),
          inventory: current.inventory
            .filter((item) => item.id !== sourceItem.id)
            .map((item) =>
              item.id === targetItem.id
                ? { ...item, quantity: item.quantity + sourceItem.quantity }
                : item,
            ),
        }
      }

      return {
        ...current,
        inventory: current.inventory.map((item) => {
          if (item.id === itemId) return { ...item, slotIndex: targetSlot }
          if (targetItem && item.id === targetItem.id) return { ...item, slotIndex: sourceItem.slotIndex }
          return item
        }),
      }
    })
  }

  const adjustCapacity = (delta: number) => {
    updateCharacter((current) => {
      const nextCapacity = Math.min(100, Math.max(1, current.inventoryCapacitySlots + delta))
      return { ...current, inventoryCapacitySlots: nextCapacity }
    })
  }

  const setCurrency = (coin: keyof CharacterRecord['currency'], raw: string) => {
    const value = raw === '' ? 0 : Number.parseInt(raw, 10)
    if (Number.isNaN(value) || value < 0) return
    updateCharacter((current) => ({
      ...current,
      currency: { ...current.currency, [coin]: value },
    }))
  }

  const consumeInventoryItem = (itemId: string) => {
    updateCharacter((current) => {
      const inventoryItem = current.inventory.find((item) => item.id === itemId)
      if (!inventoryItem) return current
      let next = current
      if (inventoryItem.catalogItemId === 'potion-of-healing') {
        next = { ...current, currentHp: Math.min(current.maxHp, current.currentHp + 7) }
      } else if (inventoryItem.catalogItemId === 'potion-of-greater-healing') {
        next = { ...current, currentHp: Math.min(current.maxHp, current.currentHp + 14) }
      }
      const nextQuantity = inventoryItem.quantity - 1
      return {
        ...next,
        equipment:
          nextQuantity > 0 ? next.equipment : removeFromEquipment(next.equipment, itemId),
        inventory:
          nextQuantity > 0
            ? next.inventory.map((item) =>
                item.id === itemId ? { ...item, quantity: nextQuantity } : item,
              )
            : next.inventory.filter((item) => item.id !== itemId),
      }
    })
  }

  const equipItem = (itemId: string, requestedSlot?: 'main' | 'off' | 'accessory') => {
    const inventoryItem = character.inventory.find((item) => item.id === itemId)
    if (!inventoryItem) return
    const item = inventoryItem.catalogItemId ? getItem(inventoryItem.catalogItemId) : null
    if (!item) {
      const equipType = inventoryItem.customEquipType
      if (!equipType) {
        setEquipmentError('Edit this item and choose its type before equipping it.')
        return
      }
      // No proficiency check: the app cannot tell how the table classifies a homebrew item.
      const slot = customEquipSlot(equipType, requestedSlot === 'off' ? 'off' : 'main')
      setEquipmentError(null)
      updateCharacter((current) => ({
        ...current,
        equipment: placeInEquipment(current.equipment, itemId, slot),
      }))
      return
    }

    if (item.category === 'Weapons') {
      const isMartial = item.type.toLowerCase().includes('martial')
      const hasWeaponProficiency =
        cls?.weaponProficiencies.some((proficiency) =>
          isMartial
            ? proficiency === 'Martial weapons'
            : proficiency === 'Simple weapons' || item.name === proficiency,
        ) ?? false
      if (!hasWeaponProficiency) {
        setEquipmentError(`${cls?.name ?? 'This character'} does not have proficiency with ${item.name}.`)
        return
      }
      setEquipmentError(null)
      updateCharacter((current) => ({
        ...current,
        equipment:
          requestedSlot === 'off'
            ? { ...current.equipment, offHandItemInstanceId: itemId }
            : { ...current.equipment, mainHandItemInstanceId: itemId },
      }))
      return
    }

    if (item.category === 'Armor') {
      if (item.type === 'Shield') {
        const canUseShield =
          cls?.armorProficiencies.some((proficiency) =>
            proficiency === 'Shields' || proficiency === 'All armor',
          ) ?? false
        if (!canUseShield) {
          setEquipmentError(`${cls?.name ?? 'This character'} does not have Shield proficiency.`)
          return
        }
        setEquipmentError(null)
        updateCharacter((current) => ({
          ...current,
          equipment: { ...current.equipment, shieldItemInstanceId: itemId },
        }))
        return
      }

      const armorType = item.type.toLowerCase()
      const hasArmorProficiency =
        cls?.armorProficiencies.some((proficiency) => {
          const normalized = proficiency.toLowerCase()
          return (
            normalized === 'all armor' ||
            (armorType.includes('light') && normalized.includes('light armor')) ||
            (armorType.includes('medium') && normalized.includes('medium armor')) ||
            (armorType.includes('heavy') && normalized.includes('heavy armor'))
          )
        }) ?? false
      if (!hasArmorProficiency) {
        setEquipmentError(`${cls?.name ?? 'This character'} does not have proficiency with ${item.type}.`)
        return
      }
      setEquipmentError(null)
      updateCharacter((current) => ({
        ...current,
        equipment: { ...current.equipment, armorItemInstanceId: itemId },
      }))
      return
    }

    if (requestedSlot === 'accessory') {
      setEquipmentError(null)
      updateCharacter((current) => ({
        ...current,
        equipment: {
          ...current.equipment,
          accessoryItemInstanceIds: current.equipment.accessoryItemInstanceIds.includes(itemId)
            ? current.equipment.accessoryItemInstanceIds
            : [...current.equipment.accessoryItemInstanceIds, itemId],
        },
      }))
      return
    }

    setEquipmentError('This item is not compatible with an equipment slot.')
  }

  const unequipItem = (slot: keyof EquipmentRecord | 'accessory', itemId?: string) => {
    setEquipmentError(null)
    updateCharacter((current) => ({
      ...current,
      equipment:
        slot === 'accessory'
          ? {
              ...current.equipment,
              accessoryItemInstanceIds: itemId
                ? current.equipment.accessoryItemInstanceIds.filter((id) => id !== itemId)
                : [],
            }
          : { ...current.equipment, [slot]: null },
    }))
  }

  const openAbilityInfo = (ability: AbilityId) => {
    const score = abilities[ability]
    const linkedSkills = SKILLS.filter((s) => s.ability === ability).map((s) => s.name)
    setInfo({
      title: ABILITY_LABELS[ability],
      subtitle: `Score ${score} (${formatSigned(abilityModifier(score))})`,
      description: ABILITY_DESCRIPTIONS[ability],
      details: [
        { label: 'Base score', value: String(character.abilities[ability]) },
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
            equipmentError={equipmentError}
            onBack={onBack}
            onSwitchToFullView={() => setViewMode('full')}
            onRetrySave={retrySave}
            onAdjustHp={adjustHp}
            onOpenAbilityInfo={openAbilityInfo}
            onOpenInfo={setInfo}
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
            onEquipItem={equipItem}
            onUnequipItem={unequipItem}
            onRemoveItem={removeInventoryItem}
          />
        </div>
        <InfoPanel content={info} onClose={() => setInfo(null)} />
      </main>
    )
  }

  return (
    <main className="sheet-shell">
      <div className="sheet-inner">
        <nav className="sheet-topbar" aria-label="Character sheet navigation">
          <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Back to characters" onClick={onBack}>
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
            <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Edit character" onClick={() => onEdit(character)}>
              <span className="sheet-topbar-icon" aria-hidden="true">✎</span>
              <span className="sheet-topbar-label">Edit</span>
            </button>
            <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Short Rest" title="Short Rest" onClick={openShortRest}>
              <span className="sheet-topbar-icon" aria-hidden="true">☾</span>
              <span className="sheet-topbar-label">Short Rest</span>
            </button>
            <button type="button" className="sheet-btn sheet-topbar-icon-btn" aria-label="Long Rest" title="Long Rest" onClick={() => setRestModal('long')}>
              <span className="sheet-topbar-icon" aria-hidden="true">☀</span>
              <span className="sheet-topbar-label">Long Rest</span>
            </button>
            {character.level < maxLevel && (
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
              Level {character.level} {species?.name ?? character.speciesId}{' '}
              {cls?.name ?? character.classId}
              {subclass ? ` · ${subclass.name}` : ''}
            </p>
            <p className="sheet-xp">
              XP {character.experience.toLocaleString()} · Proficiency Bonus {formatSigned(pb)}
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
                <span className="sheet-kicker">Hit Points</span>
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
          </div>

          <div className="sheet-death-saves" aria-label="Death saving throws">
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
          </div>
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
          {canCastSpells && (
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
              const mod = abilityModifier(score)
              return (
                <button
                  key={ability}
                  type="button"
                  className="sheet-ability-tile"
                  onClick={() => openAbilityInfo(ability)}
                >
                  <span className="sheet-ability-code">{ability.toUpperCase()}</span>
                  <strong className="sheet-ability-mod">{formatSigned(mod)}</strong>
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
                const proficient = cls?.savingThrows.includes(ability) ?? false
                const bonus = savingThrowBonus({
                  score: abilities[ability],
                  proficient,
                  level: character.level,
                })
                return (
                  <li key={ability}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() =>
                        setInfo({
                          title: `${ABILITY_LABELS[ability]} Saving Throw`,
                          subtitle: proficient ? 'Proficient' : 'Not proficient',
                          description: ABILITY_DESCRIPTIONS[ability],
                          details: [
                            { label: 'Ability modifier', value: formatSigned(abilityModifier(abilities[ability])) },
                            { label: 'Proficiency bonus', value: proficient ? formatSigned(pb) : '+0' },
                            { label: 'Total bonus', value: formatSigned(bonus) },
                          ],
                        })
                      }
                    >
                      <span className={`sheet-prof-dot${proficient ? ' is-filled' : ''}`} aria-hidden="true" />
                      <span className="sheet-list-label">{ABILITY_LABELS[ability]}</span>
                      <strong className="sheet-list-bonus">{formatSigned(bonus)}</strong>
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
                const proficiency = record?.proficiency ?? 'none'
                const customBonus = record?.customBonus ?? 0
                const bonus = skillBonus({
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
                        setInfo({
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
          </section>
        </div>
        )}

        {activeTab === 'spells' && canCastSpells && (
          <section aria-label="Spellbook">
            <h2 className="sheet-section-title">Spellbook</h2>
            <div className="sheet-spell-summary">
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
            </div>

            <div className="sheet-spell-slots" aria-label="Spell slots">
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
            </div>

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

            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => {
              const spells = character.spells
                .map((known) => ({ known, spell: getSpell(known.spellId) }))
                .filter(({ spell }) => spell?.level === level)
              if (spells.length === 0) return null
              return (
                <div className="sheet-spell-level" key={level}>
                  <h3>{level === 0 ? 'Cantrips' : `Level ${level}`}</h3>
                  <ul className="sheet-feature-list">
                    {spells.map(({ known, spell }) =>
                      spell ? (
                        <li className="sheet-spell-item" key={spell.id}>
                          <button
                            type="button"
                            className="sheet-feature-main"
                            onClick={() =>
                              setInfo({
                                title: spell.name,
                                subtitle: `${spell.school} · ${level === 0 ? 'Cantrip' : `Level ${level}`}`,
                                description: spell.description,
                                details: [
                                  { label: 'Casting time', value: spell.castingTime },
                                  { label: 'Range', value: spell.range },
                                  { label: 'Components', value: spell.components },
                                  { label: 'Duration', value: spell.duration },
                                  ...(spell.higherLevel
                                    ? [{ label: 'At higher levels', value: spell.higherLevel }]
                                    : []),
                                ],
                              })
                            }
                          >
                            <span className="sheet-feature-name">{spell.name}</span>
                            <span className="sheet-feature-source">
                              {known.prepared ? 'Prepared' : 'Known'}
                              {spell.concentration ? ' · Concentration' : ''}
                              {spell.ritual ? ' · Ritual' : ''}
                            </span>
                          </button>
                          {level > 0 && (
                            <button
                              type="button"
                              className="sheet-chip-btn"
                              aria-label={`${known.prepared ? 'Unprepare' : 'Prepare'} ${spell.name}`}
                              aria-pressed={known.prepared}
                              onClick={() => toggleSpellPrepared(spell.id)}
                            >
                              {known.prepared ? 'Prepared' : 'Prepare'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="sheet-chip-btn is-danger"
                            aria-label={`Remove ${spell.name}`}
                            onClick={() => removeSpell(spell.id)}
                          >
                            ×
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </div>
              )
            })}
          </section>
        )}

        {activeTab === 'gear' && (
          <section aria-label="Inventory and equipment">
          <h2 className="sheet-section-title">Inventory &amp; Equipment</h2>
          <InventoryGrid
            character={character}
            inventoryError={inventoryError}
            equipmentError={equipmentError}
            onAddCatalogItem={addCatalogItem}
            onAddCustomItem={addCustomItem}
            onEditCustomItem={editCustomItem}
            onAdjustQuantity={adjustInventoryQuantity}
            onMoveOrStackItem={moveInventoryItem}
            onAdjustCapacity={adjustCapacity}
            onSetCurrency={setCurrency}
            onConsumeItem={consumeInventoryItem}
            onEquipItem={equipItem}
            onUnequipItem={unequipItem}
            onRemoveItem={removeInventoryItem}
          />

          <div className="sheet-equipment-grid">
            {(
              [
                ['Main Hand', 'mainHandItemInstanceId'],
                ['Off Hand', 'offHandItemInstanceId'],
                ['Armor', 'armorItemInstanceId'],
                ['Shield', 'shieldItemInstanceId'],
              ] as const
            ).map(([label, slot]) => {
              const itemId = character.equipment[slot]
              const item = itemId ? character.inventory.find((inventoryItem) => inventoryItem.id === itemId) : null
              const catalogItem = item?.catalogItemId ? getItem(item.catalogItemId) : null
              const name = item?.customName ?? catalogItem?.name
              return (
                <div className="sheet-equipment-slot" key={slot}>
                  <span>{label}</span>
                  <strong>{name ?? 'Empty'}</strong>
                  {itemId && (
                    <button type="button" className="sheet-chip-btn" onClick={() => unequipItem(slot)}>
                      Unequip
                    </button>
                  )}
                </div>
              )
            })}
            <div className="sheet-equipment-slot">
              <span>Accessories</span>
              <strong>
                {character.equipment.accessoryItemInstanceIds
                  .map((itemId) => {
                    const item = character.inventory.find((inventoryItem) => inventoryItem.id === itemId)
                    return item?.customName ?? (item?.catalogItemId ? getItem(item.catalogItemId)?.name : null)
                  })
                  .filter(Boolean)
                  .join(', ') || 'Empty'}
              </strong>
            </div>
          </div>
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
                  conScore: character.abilityOverrides.con ?? abilities.con,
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

      <InfoPanel content={info} onClose={() => setInfo(null)} />
    </main>
  )
}
