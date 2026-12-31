import { Badge } from '../../components/Badge/Badge'
import { Icon } from '../../components/Icon/Icon'
import './EquipmentSlot.css'

export type EquipmentSlotProps = {
  label: string
  itemName?: string
  onSelect?: () => void
}

export const EquipmentSlot = ({ label, itemName, onSelect }: EquipmentSlotProps) => (
  <button
    type="button"
    className="ds-equipment-slot"
    aria-label={`${label}: ${itemName ?? 'пусто'}`}
    disabled={!onSelect}
    onClick={onSelect}
  >
    <span className="ds-equipment-slot__label">{label}</span>
    <Icon name={itemName ? 'check' : 'plus'} />
    <span className="ds-equipment-slot__item">{itemName ?? 'Пусто'}</span>
    {itemName && <Badge variant="accent">Экипировано</Badge>}
  </button>
)
