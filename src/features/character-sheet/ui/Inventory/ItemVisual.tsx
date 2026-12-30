import { getItem } from '../../compendium'
import type { InventoryItemRecord } from '../../domain/character'
import { RpgItemIcon } from './RpgIcons'
import { resolveItemIconId } from './rpgIconModel'

/** The item's own picture when it has one, otherwise its icon. */
export const ItemVisual = ({
  item,
  className = 'rpg-icon',
}: {
  item: InventoryItemRecord
  className?: string
}) => {
  if (item.customImageDataUrl) {
    return <img src={item.customImageDataUrl} alt="" draggable={false} className={`${className} is-image`} />
  }
  const catalogItem = item.catalogItemId ? (getItem(item.catalogItemId) ?? null) : null
  return <RpgItemIcon iconId={resolveItemIconId(item, catalogItem)} className={className} />
}
