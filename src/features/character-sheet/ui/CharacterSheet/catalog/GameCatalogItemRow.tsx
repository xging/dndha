import type { CharacterRecord } from '../../../domain/character'
import { elementStatus } from '../../../domain/characterElements'
import {
  itemMatchesClass,
  itemMatchesRace,
  type GameItemDefinition,
  type RecoveryEvent,
} from '../../../domain/gameContent'
import type { CatalogMessages } from '../../../i18n/messages'
import { ElementDetails } from '../elements/ElementDetails'

type GameCatalogItemRowProps = {
  item: GameItemDefinition
  character: CharacterRecord
  messages: CatalogMessages
  recoveryEvents: readonly RecoveryEvent[]
  reason?: string
  isOnCharacter: boolean
  removable: boolean
  pending: boolean
  bulkMode: boolean
  freeSelection: boolean
  spellPicker: boolean
  deleting: boolean
  removing: boolean
  onEdit: () => void
  onDelete: () => void
  onRemove: () => void
  onToggleSelection: () => void
  onAdd: () => void
}

export const GameCatalogItemRow = ({
  item,
  character,
  messages: t,
  recoveryEvents,
  reason,
  isOnCharacter,
  removable,
  pending,
  bulkMode,
  freeSelection,
  spellPicker,
  deleting,
  removing,
  onEdit,
  onDelete,
  onRemove,
  onToggleSelection,
  onAdd,
}: GameCatalogItemRowProps) => {
  const custom = item.source.kind === 'custom'
  const key = `${item.category}:${item.id}`
  const element = character.elements?.find(({ definition }) => definition.id === item.id)
  const status = element && elementStatus(character, element)
  const availability = status?.kind === 'no-resource' ? t.status.noResource(status.resource)
    : status?.kind === 'no-uses' ? t.status.noUses
      : status?.kind === 'cooldown' ? t.status.cooldown : null
  const mismatch = !freeSelection &&
    ((character.classId && !itemMatchesClass(item, character.classId)) ||
      (character.speciesId && !itemMatchesRace(item, character.speciesId)))

  return (
    <li key={key} className={`catalog-row${isOnCharacter ? ' is-added' : ''}`}>
      <details>
        <summary>
          <span className="catalog-item-heading">
            {item.icon && <span className="catalog-icon" aria-hidden="true">{item.icon}</span>}
            <span className="catalog-name">{item.name}</span>
          </span>
          <span className="catalog-meta">
            {[t.categories[item.category], item.type, item.source.name, isOnCharacter && t.added,
              availability, mismatch && t.mismatch].filter(Boolean).join(' · ')}
          </span>
          {reason && <span className="catalog-reason">{reason}</span>}
        </summary>
        <ElementDetails item={item} recoveryEvents={recoveryEvents} />
        {(custom || (isOnCharacter && item.category === 'spell')) && (
          <div className="free-actions">
            <button type="button" className="sheet-btn" onClick={onEdit}>
              {t.editItem(item.name)}
            </button>
            {custom && (
              <button type="button" className="sheet-btn" onClick={onDelete}>
                {deleting ? t.confirmDelete(item.name) : t.deleteItem(item.name)}
              </button>
            )}
          </div>
        )}
      </details>
      {isOnCharacter ? removable ? (
        <button type="button" className="sheet-btn catalog-item-action"
          aria-label={removing ? t.confirmRemove(item.name) : t.removeItem(item.name)}
          onClick={onRemove}>
          {removing ? t.confirmRemoveAction : t.remove}
        </button>
      ) : null : bulkMode ? (
        <button type="button" className="sheet-btn catalog-item-action" aria-pressed={pending}
          aria-label={pending ? t.deselectItem(item.name) : t.selectItem(item.name)}
          onClick={onToggleSelection}>
          {pending ? '✓' : '+'}
        </button>
      ) : (
        <button type="button" className="sheet-btn catalog-item-action" aria-label={t.addItem(item.name)}
          onClick={onAdd}>
          {spellPicker ? '+' : t.add}
        </button>
      )}
    </li>
  )
}
