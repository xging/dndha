import { useMemo, useState } from 'react'
import { isAttuned, setAttuned } from '../../domain/attunement'
import type { CharacterRecord } from '../../domain/character'
import { equipInSlot, suggestSlot, unequipItem } from '../../domain/equipment'
import type { EquipmentSlotId } from '../../domain/equipmentSlots'
import { itemName, resolveItemProfile } from '../../domain/items'
import {
  DEFAULT_EQUIPMENT_RULES,
  resolveEquipmentRules,
  type EquipmentRulesConfig,
} from '../../rules/equipment/config'
import {
  buildEquipmentContext,
  evaluateEquipment,
  introducedViolations,
  type EquipmentReference,
} from '../../rules/equipment/engine'
import type { RuleViolation } from '../../rules/equipment/types'

/** Marks a drag that starts from an equipment slot, so the bag knows to unequip. */
export const EQUIPPED_DRAG_TYPE = 'application/x-equipped-item'

type CharacterChange = (current: CharacterRecord) => CharacterRecord

const FREE_EQUIPMENT_RULES: EquipmentRulesConfig = { ...DEFAULT_EQUIPMENT_RULES, mode: 'free' }

export type EquipmentDialogState =
  | { type: 'slot'; slotId: EquipmentSlotId }
  | { type: 'item'; itemId: string }
  | { type: 'choose-slot'; itemId: string }
  | { type: 'warnings'; itemId: string }
  | { type: 'extras' }
  | { type: 'settings' }

export type PendingChange = {
  itemName: string
  confirmLabel: string
  closesDialog: boolean
  violations: RuleViolation[]
  change: CharacterChange
}

export type UseEquipmentInput = EquipmentReference & {
  character: CharacterRecord
  updateCharacter: (change: CharacterChange) => void
}

/**
 * Connects the equipment, attunement and rules modules for the UI. This is the only place
 * that decides what to do with a rule result: ask the player, then do what they chose.
 */
export const useEquipment = ({ character, updateCharacter, classes, species }: UseEquipmentInput) => {
  const [dialog, setDialog] = useState<EquipmentDialogState | null>(null)
  const [pending, setPending] = useState<PendingChange | null>(null)

  const reference = useMemo<EquipmentReference>(() => ({ classes, species }), [classes, species])
  const config = character.ruleset === 'free'
    ? FREE_EQUIPMENT_RULES
    : character.equipmentRules ?? DEFAULT_EQUIPMENT_RULES
  const rules = useMemo(() => resolveEquipmentRules(config), [config])
  const evaluate = (record: CharacterRecord) =>
    evaluateEquipment(buildEquipmentContext(record, reference), rules)
  const violations = evaluate(character)

  const requestChange = (
    itemId: string,
    confirmLabel: string,
    closesDialog: boolean,
    change: CharacterChange,
  ) => {
    const item = character.inventory.find((entry) => entry.id === itemId)
    if (!item) return
    const introduced = introducedViolations(violations, evaluate(change(character)), itemId)
    if (introduced.length > 0) {
      setPending({
        itemName: itemName(item),
        confirmLabel,
        closesDialog,
        violations: introduced,
        change,
      })
      return
    }
    updateCharacter(change)
    if (closesDialog) setDialog(null)
  }

  const equip = (itemId: string, slotId: EquipmentSlotId) =>
    requestChange(itemId, 'Equip anyway', true, (current) => ({
      ...current,
      equipment: equipInSlot(current.equipment, itemId, slotId),
    }))

  const setRules = (next: EquipmentRulesConfig) =>
    updateCharacter((current) => current.ruleset === 'free' ? current : { ...current, equipmentRules: next })

  return {
    character,
    reference,
    config,
    rules,
    dialog,
    pending,
    openDialog: setDialog,
    closeDialog: () => setDialog(null),
    violationsFor: (itemId: string) => violations.filter((entry) => entry.itemId === itemId),
    equip,
    /** Uses the obvious free slot, or asks when there is none. */
    quickEquip: (itemId: string) => {
      const item = character.inventory.find((entry) => entry.id === itemId)
      if (!item) return
      const slotId = suggestSlot(character.equipment, resolveItemProfile(item).slots)
      if (slotId) equip(itemId, slotId)
      else setDialog({ type: 'choose-slot', itemId })
    },
    unequip: (itemId: string) => {
      setDialog(null)
      updateCharacter((current) => ({
        ...current,
        equipment: unequipItem(current.equipment, itemId),
      }))
    },
    toggleAttunement: (itemId: string) => {
      if (isAttuned(character, itemId)) {
        updateCharacter((current) => setAttuned(current, itemId, false))
        return
      }
      requestChange(itemId, 'Attune anyway', false, (current) => setAttuned(current, itemId, true))
    },
    toggleBonuses: (itemId: string) =>
      updateCharacter((current) => ({
        ...current,
        inventory: current.inventory.map((item) =>
          item.id === itemId ? { ...item, bonusesDisabled: !item.bonusesDisabled } : item,
        ),
      })),
    confirmPending: () => {
      if (!pending) return
      updateCharacter(pending.change)
      setPending(null)
      if (pending.closesDialog) setDialog(null)
    },
    cancelPending: () => setPending(null),
    setRules,
    muteWarning: (key: string) =>
      setRules({
        ...config,
        homebrew: {
          ...config.homebrew,
          mutedWarnings: [...config.homebrew.mutedWarnings, key],
        },
      }),
  }
}

export type EquipmentController = ReturnType<typeof useEquipment>
