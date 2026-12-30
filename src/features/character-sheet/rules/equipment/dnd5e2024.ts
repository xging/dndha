import { ABILITY_IDS } from '../../domain/character'
import { isExtraSlot, slotLabel } from '../../domain/equipmentSlots'
import { isArmorKind, type ItemProfile } from '../../domain/items'
import type { EquipmentEntry, EquipmentRuleContext, EquipmentRuleset } from './types'

/** "Light crossbows" and "Light Crossbow" are the same weapon. */
const normalizeName = (value: string): string => {
  return value.trim().toLowerCase().replace(/s$/, '')
}

export const hasWeaponProficiency = (item: ItemProfile, proficiencies: readonly string[]): boolean => {
  const known = proficiencies.map(normalizeName)
  return known.includes(`${item.weaponTraining} weapon`) || known.includes(normalizeName(item.name))
}

export const hasArmorTraining = (
  item: ItemProfile,
  proficiencies: readonly string[],
): 'yes' | 'no' | 'nonmetal-only' => {
  const category = item.kind === 'shield' ? 'shield' : item.kind.replace('-', ' ')
  let nonmetalOnly = false
  for (const proficiency of proficiencies) {
    const value = proficiency.toLowerCase()
    if (!value.startsWith('all armor') && !value.startsWith(category)) continue
    if (!item.metal || !value.includes('nonmetal')) return 'yes'
    nonmetalOnly = true
  }
  return nonmetalOnly ? 'nonmetal-only' : 'no'
}

const otherEquipped = (entry: EquipmentEntry, context: EquipmentRuleContext): EquipmentEntry[] => {
  return context.entries.filter((other) => other.slotId && other.item.id !== entry.item.id)
}

const joinNames = (ids: readonly string[], context: EquipmentRuleContext): string => {
  return ids.map(context.nameOf).join(', ')
}

export const DND_5E_2024_EQUIPMENT: EquipmentRuleset = {
  id: 'dnd-5e-2024',
  label: 'D&D 5e (2024)',
  attunementLimit: 3,
  checks: {
    'weapon-proficiency': ({ item }, context) => {
      if (item.kind !== 'weapon' || !item.weaponTraining || !context.weaponProficiencies) return null
      if (hasWeaponProficiency(item, context.weaponProficiencies)) return null
      // Conditional proficiencies require weapon properties that the item model does not yet track.
      if (context.weaponProficiencies.some((value) =>
        value.toLowerCase().startsWith(`${item.weaponTraining} (`))) return null
      return {
        reason: `${context.className} has no proficiency with this ${item.weaponTraining} weapon.`,
        consequence: 'You do not add your Proficiency Bonus to attack rolls made with it.',
      }
    },

    'armor-proficiency': ({ item }, context) => {
      if (!isArmorKind(item.kind) || !context.armorProficiencies) return null
      const training = hasArmorTraining(item, context.armorProficiencies)
      if (training === 'yes') return null
      return {
        reason:
          training === 'nonmetal-only'
            ? `${context.className} is trained only with nonmetal armor of this type.`
            : `${context.className} has no training with ${item.kind.replace('-', ' ')}.`,
        consequence:
          'You have Disadvantage on D20 Tests that involve Strength or Dexterity, and you cannot cast spells.',
      }
    },

    'shield-proficiency': ({ item }, context) => {
      if (item.kind !== 'shield' || !context.armorProficiencies) return null
      if (hasArmorTraining(item, context.armorProficiencies) === 'yes') return null
      return {
        reason: `${context.className} has no training with shields.`,
        consequence: 'You do not gain the Armor Class bonus of the shield.',
      }
    },

    'ability-requirement': ({ item }, context) => {
      const missing = ABILITY_IDS.filter(
        (ability) => !context.unassignedAbilities?.includes(ability) &&
          context.abilities[ability] < (item.abilityRequirements[ability] ?? 0),
      )
      if (missing.length === 0) return null
      const consequence = isArmorKind(item.kind)
        ? 'Your Speed is reduced by 10 feet while you wear it.'
        : item.kind === 'weapon'
          ? 'You have Disadvantage on attack rolls made with it.'
          : 'The item may not work for you. Ask your DM.'
      return {
        reason: missing
          .map(
            (ability) =>
              `Requires ${ability.toUpperCase()} ${item.abilityRequirements[ability]}, you have ${context.abilities[ability]}.`,
          )
          .join(' '),
        consequence,
      }
    },

    'class-restriction': ({ item }, context) =>
      !context.classId || item.classIds.length === 0 || item.classIds.includes(context.classId)
        ? null
        : {
            reason: `Made for: ${joinNames(item.classIds, context)}. You are a ${context.className}.`,
            consequence: 'You cannot attune to it or use its magical properties.',
          },

    'species-restriction': ({ item }, context) =>
      !context.speciesId || item.speciesIds.length === 0 || item.speciesIds.includes(context.speciesId)
        ? null
        : {
            reason: `Made for: ${joinNames(item.speciesIds, context)}. Your species is ${context.speciesName}.`,
            consequence: 'You cannot attune to it or use its magical properties.',
          },

    'level-requirement': ({ item }, context) =>
      item.minLevel === null || context.level >= item.minLevel
        ? null
        : {
            reason: `Requires level ${item.minLevel}, you are level ${context.level}.`,
            consequence: 'Its properties may not work until you reach that level.',
          },

    'attunement-required': ({ item, attunedIndex }) =>
      !item.requiresAttunement || attunedIndex !== null
        ? null
        : {
            reason: 'This item requires attunement, and you are not attuned to it.',
            consequence: 'You gain only its nonmagical benefits.',
          },

    'attunement-limit': ({ attunedIndex }, context, limit) => {
      if (attunedIndex === null || attunedIndex < limit) return null
      const total = context.entries.filter((entry) => entry.attunedIndex !== null).length
      return {
        reason: `You are attuned to ${total} items. The limit is ${limit}.`,
        consequence: 'You must end attunement to another item before this one can work.',
      }
    },

    'two-handed': (entry, context) => {
      if (entry.slotId !== 'main-hand' && entry.slotId !== 'off-hand') return null
      const otherSlot = entry.slotId === 'main-hand' ? 'off-hand' : 'main-hand'
      const other = context.entries.find((candidate) => candidate.slotId === otherSlot)
      if (!other) return null
      const heavy = entry.item.twoHanded ? entry.item : other.item.twoHanded ? other.item : null
      if (!heavy) return null
      const held = heavy === entry.item ? other.item : entry.item
      return {
        reason: `${heavy.name} needs two hands, but your other hand holds ${held.name}.`,
        consequence: `You cannot attack with ${heavy.name} until the other hand is free.`,
      }
    },

    'item-conflict': (entry, context) => {
      const others = otherEquipped(entry, context)
      if (isArmorKind(entry.item.kind)) {
        const armor = others.find((other) => isArmorKind(other.item.kind))
        if (armor) {
          return {
            reason: `You already wear ${armor.item.name}.`,
            consequence: 'You can wear only one suit of armor. Your AC uses the one in the Chest slot first.',
          }
        }
      }
      if (entry.item.kind === 'shield') {
        const shield = others.find((other) => other.item.kind === 'shield')
        if (shield) {
          return {
            reason: `You already use ${shield.item.name}.`,
            consequence: 'You benefit from only one shield at a time. Your AC uses the Off Hand first.',
          }
        }
      }
      const tag = entry.item.conflictTag?.toLowerCase()
      const sameTag = tag && others.find((other) => other.item.conflictTag?.toLowerCase() === tag)
      return sameTag
        ? {
            reason: `Does not work together with ${sameTag.item.name} (${entry.item.conflictTag}).`,
            consequence: 'Only one of these items should give its benefits.',
          }
        : null
    },

    'unusual-slot': ({ item, slotId }) => {
      if (!slotId || isExtraSlot(slotId) || item.slots.includes(slotId)) return null
      return {
        reason:
          item.slots.length > 0
            ? `Meant for ${item.slots.map(slotLabel).join(' or ')}, not ${slotLabel(slotId)}.`
            : `This item is not normally worn in the ${slotLabel(slotId)} slot.`,
        consequence: 'An item must be worn or held as intended for its properties to work.',
      }
    },

    'special-restriction': ({ item }) =>
      item.restriction
        ? {
            reason: item.restriction,
            consequence: 'The app cannot check this condition. If you do not meet it, ask your DM.',
          }
        : null,
  },
}
