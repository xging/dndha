import { useState } from 'react'
import type { CharacterRecord } from '../domain/character'
import { characterResources, hasConfiguredHp } from '../domain/characterProfile'
import { applyDamage, applyHealing } from '../rules/engine'

type UseCharacterSheetActionsProps = {
  character: CharacterRecord
  spellSlots: number[]
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onConfigureHp: () => void
  consumeInventoryItem: (id: string) => void
}

export const useCharacterSheetActions = ({
  character,
  spellSlots,
  updateCharacter,
  onConfigureHp,
  consumeInventoryItem,
}: UseCharacterSheetActionsProps) => {
  const [hpInput, setHpInput] = useState('')
  const free = character.ruleset === 'free'
  const hpConfigured = hasConfiguredHp(character)

  const consumeItem = (id: string) => {
    const catalogId = character.inventory.find((item) => item.id === id)?.catalogItemId
    if (!free && !hpConfigured && (catalogId === 'potion-of-healing' || catalogId === 'potion-of-greater-healing')) {
      onConfigureHp()
      return
    }
    consumeInventoryItem(id)
  }

  const adjustHp = (delta: number) => {
    if (!hpConfigured) {
      onConfigureHp()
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
      ...resource,
      current: Math.min(resource.max, Math.max(0, resource.current + delta)),
    } : resource)
    return current.free
      ? { ...current, free: { ...current.free, resources } }
      : { ...current, resources }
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

  const setPhoto = (dataUrl: string | null) => {
    updateCharacter((current) => {
      const next = { ...current, portraitDataUrl: dataUrl }
      delete next.fullBodyImageDataUrl
      return next
    })
  }

  return {
    hpInput,
    setHpInput,
    adjustHp,
    applyCustomHp,
    toggleDeathSave,
    adjustFeatureUses,
    adjustFreeResource,
    adjustSpellSlot,
    consumeItem,
    setPhoto,
  }
}
