import type { CharacterRecord } from '../../../domain/character'
import { elementStatus, isUsable, markReady, restoreUse, spendElement } from '../../../domain/characterElements'
import type { GameItemDefinition } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'

export const ElementUsage = ({ character, item, updateCharacter }: {
  character: CharacterRecord
  item: GameItemDefinition
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) => {
  const { m } = useI18n()
  const t = m.catalog
  const element = character.elements?.find(({ definition }) => definition.id === item.id)
  if (!element || !isUsable(item)) return null
  const status = elementStatus(character, element)
  const statusText = status.kind === 'no-resource' ? t.status.noResource(status.resource)
    : status.kind === 'no-uses' ? t.status.noUses : status.kind === 'cooldown' ? t.status.cooldown : null
  return <div className="catalog-uses">
    <span role="status">
      {item.usage?.limit !== undefined ? t.usesLeft(Math.max(0, item.usage.limit - element.used), item.usage.limit)
        : element.used > 0 ? t.timesUsed(element.used) : null}
      {statusText && <> <strong>{statusText}</strong></>}
    </span>
    <button type="button" className="sheet-btn" disabled={status.kind !== 'ready'}
      aria-label={m.useFeature(item.name)} onClick={() => updateCharacter((current) => spendElement(current, item.id))}>
      {item.usage?.cost ? t.useFor(item.usage.cost.amount, item.usage.cost.resource) : t.use}
    </button>
    {element.coolingDown && <button type="button" className="sheet-btn"
      onClick={() => updateCharacter((current) => markReady(current, item.id))}>{t.markReady}</button>}
    {element.used > 0 && <button type="button" className="sheet-btn" aria-label={t.undoUse(item.name)}
      onClick={() => updateCharacter((current) => restoreUse(current, item.id))}>{t.undo}</button>}
  </div>
}
