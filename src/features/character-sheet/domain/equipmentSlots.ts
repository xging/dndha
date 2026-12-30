/** The same 14 body slots for every character, whatever the class, species or level. */
export const PRIMARY_SLOT_IDS = [
  'head',
  'neck',
  'shoulders',
  'cloak',
  'chest',
  'bracers',
  'hands',
  'waist',
  'legs',
  'feet',
  'main-hand',
  'off-hand',
  'ring-1',
  'ring-2',
] as const

/** Universal slots for anything that has no place on the body: talismans, tattoos, homebrew. */
export const EXTRA_SLOT_IDS = [
  'extra-1',
  'extra-2',
  'extra-3',
  'extra-4',
  'extra-5',
  'extra-6',
  'extra-7',
  'extra-8',
  'extra-9',
  'extra-10',
] as const

export const EQUIPMENT_SLOT_IDS = [...PRIMARY_SLOT_IDS, ...EXTRA_SLOT_IDS] as const

export type PrimarySlotId = (typeof PRIMARY_SLOT_IDS)[number]
export type ExtraSlotId = (typeof EXTRA_SLOT_IDS)[number]
export type EquipmentSlotId = PrimarySlotId | ExtraSlotId

/** Where a wearable is meant to go. A ring fits either ring slot. */
export const WEAR_SLOT_IDS = [
  'head',
  'neck',
  'shoulders',
  'cloak',
  'chest',
  'bracers',
  'hands',
  'waist',
  'legs',
  'feet',
  'ring',
] as const
export type WearSlotId = (typeof WEAR_SLOT_IDS)[number]

const PRIMARY_SLOT_LABELS: Record<PrimarySlotId, string> = {
  head: 'Head',
  neck: 'Neck',
  shoulders: 'Shoulders',
  cloak: 'Cloak',
  chest: 'Chest',
  bracers: 'Bracers',
  hands: 'Hands',
  waist: 'Waist',
  legs: 'Legs',
  feet: 'Feet',
  'main-hand': 'Main Hand',
  'off-hand': 'Off Hand',
  'ring-1': 'Ring 1',
  'ring-2': 'Ring 2',
}

export const isExtraSlot = (slotId: EquipmentSlotId): slotId is ExtraSlotId => {
  return slotId.startsWith('extra-')
}

export const slotLabel = (slotId: EquipmentSlotId): string => {
  return isExtraSlot(slotId)
    ? `Extra ${slotId.slice('extra-'.length)}`
    : PRIMARY_SLOT_LABELS[slotId]
}

export const wearSlotLabel = (slotId: WearSlotId): string => {
  return slotId === 'ring' ? 'Ring' : PRIMARY_SLOT_LABELS[slotId]
}

export const slotsForWear = (slotId: WearSlotId): PrimarySlotId[] => {
  return slotId === 'ring' ? ['ring-1', 'ring-2'] : [slotId]
};
