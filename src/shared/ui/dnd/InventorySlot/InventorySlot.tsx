import { Badge } from '../../components/Badge/Badge'
import { Icon } from '../../components/Icon/Icon'
import './InventorySlot.css'

export type InventorySlotProps = {
  item?: {
    name: string
    quantity?: number
  }
  onSelect?: () => void
}

export const InventorySlot = ({ item, onSelect }: InventorySlotProps) => (
  <button
    type="button"
    className="ds-inventory-slot"
    aria-label={item ? `${item.name}${item.quantity !== undefined ? `, количество ${item.quantity}` : ''}` : 'Пустой слот инвентаря'}
    disabled={!onSelect}
    onClick={onSelect}
  >
    <Icon name={item ? 'check' : 'plus'} size="lg" />
    <span className="ds-inventory-slot__name">{item?.name ?? 'Пусто'}</span>
    {item?.quantity !== undefined && <Badge>{item.quantity}</Badge>}
  </button>
)
