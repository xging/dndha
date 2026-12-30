import { isExtraSlot, type EquipmentSlotId, type PrimarySlotId } from '../../domain/equipmentSlots'

const GLYPHS: Record<PrimarySlotId, string> = {
  head: 'M5 14a7 7 0 0114 0v5h-4v-5H9v5H5zM12 7v7',
  neck: 'M5 5c0 6 3 9 7 9s7-3 7-9M12 14l-2.5 3 2.5 3 2.5-3z',
  shoulders: 'M10 8c-4 0-7 3-7 8h6zM14 8c4 0 7 3 7 8h-6zM10 8h4',
  cloak: 'M9 4h6l4 16c-4-1.500-10-1.500-14 0zM9 4l3 4 3-4',
  chest: 'M8 4l4 2 4-2 4 4-3 4v8H7v-8L4 8z',
  bracers: 'M7 4h10l-1.500 16h-7zM7.500 9h9M8 15h8',
  hands: 'M7 20v-7L5 9l2-1 2 3V5h2v5-6h2v6-5h2v6-4h2v8l-2 5z',
  waist: 'M3 9h18v6H3zM9.500 7.500h5v9h-5z',
  legs: 'M7 4h10l1 16h-4l-2-10-2 10H6z',
  feet: 'M8 4h5v9l6 3v4H8z',
  'main-hand': 'M19 4l-9 9M19 4l-1 4-7 6-1-1 6-7zM7 12l5 5M9 15l-4 4',
  'off-hand': 'M12 4l7 2.500v5c0 4-3 7-7 8.500-4-1.500-7-4.500-7-8.500v-5z',
  'ring-1': 'M12 9a5.500 5.500 0 100 11 5.500 5.500 0 000-11zM9.500 4h5L12 9z',
  'ring-2': 'M12 9a5.500 5.500 0 100 11 5.500 5.500 0 000-11zM9.500 4h5L12 9z',
}

export const SlotGlyph = ({ slotId }: { slotId: EquipmentSlotId }) => {
  return (
    <svg viewBox="0 0 24 24" className="equip-glyph" aria-hidden="true">
      <path d={isExtraSlot(slotId) ? 'M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z' : GLYPHS[slotId]} />
    </svg>
  )
}
