import type { CharacterRecord } from '../../../domain/character'
import { elementStatus, isUsable, markReady, restoreUse, spendElement } from '../../../domain/characterElements'
import { itemSpellLevel, type CharacterElement, type GameItemCategory, type RecoveryEvent } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { ElementDetails } from './ElementDetails'
import '../catalog/GameCatalog.css'
import { SpellActions } from '../spells/SpellActions'
import { SpellProgression } from '../spells/SpellProgression'

type Props = {
  character: CharacterRecord
  categories: readonly GameItemCategory[]
  recoveryEvents: readonly RecoveryEvent[]
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onEditSpell: (id: string) => void
  onCastSpell: (id: string) => void
  hasSpellSlots: boolean
}

/** The character's own items of the given categories, with usage tracking. */
export const ElementList = ({ character, categories, recoveryEvents, updateCharacter, onEditSpell, onCastSpell, hasSpellSlots }: Props) => {
  const elements = character.elements?.filter(({ definition }) => categories.includes(definition.category)) ?? []
  if (!elements.length) return null
  return (
    <ul className="catalog-list">
      {elements.map((element) => (
        <ElementRow key={element.definition.id} character={character} element={element}
          recoveryEvents={recoveryEvents} updateCharacter={updateCharacter} onEditSpell={onEditSpell}
          onCastSpell={onCastSpell} hasSpellSlots={hasSpellSlots} />
      ))}
    </ul>
  )
}

const ElementRow = ({ character, element, recoveryEvents, updateCharacter, onEditSpell, onCastSpell, hasSpellSlots }: Omit<Props, 'categories'> & {
  element: CharacterElement
}) => {
  const { m } = useI18n()
  const t = m.catalog
  const { definition, used, coolingDown, prepared } = element
  const { limit, cost } = definition.usage ?? {}
  const status = elementStatus(character, element)
  const spellLevel = Number(definition.properties?.find(({ name }) => name === 'Level')?.value)
  const statusText = status.kind === 'no-resource' ? t.status.noResource(status.resource)
    : status.kind === 'no-uses' ? t.status.noUses
      : status.kind === 'cooldown' ? t.status.cooldown : null

  return (
    <li className="catalog-row">
      <details>
        <summary>
          {definition.icon && <span className="catalog-icon" aria-hidden="true">{definition.icon}</span>}
          <span className="catalog-name">{definition.name}</span>
        </summary>
        <ElementDetails item={definition} recoveryEvents={recoveryEvents} />
      </details>
      {definition.category === 'spell' && spellLevel > 0 && (
        <label className="free-actions">
          <input type="checkbox" checked={prepared ?? false} onChange={(event) => {
            const checked = event.target.checked
            updateCharacter((current) => ({
              ...current,
              elements: current.elements?.map((entry) => entry.definition.id === definition.id
                ? { ...entry, prepared: checked } : entry),
            }))
          }} />
          {t.prepared}
        </label>
      )}
      {definition.category === 'spell' && <SpellActions item={definition}
        onEdit={() => onEditSpell(definition.id)}
        onCast={hasSpellSlots && (itemSpellLevel(definition) ?? 0) > 0 ? () => onCastSpell(definition.id) : undefined}
        updateCharacter={updateCharacter} />}
      {definition.category === 'spell' && <SpellProgression character={character} item={definition}
        upgradeLevel={element.upgradeLevel} updateCharacter={updateCharacter} />}
      {isUsable(definition) && (
        <div className="catalog-uses">
          <span role="status">
            {limit !== undefined ? t.usesLeft(Math.max(0, limit - used), limit) : used > 0 ? t.timesUsed(used) : null}
            {statusText && <> <strong>{statusText}</strong></>}
          </span>
          <button type="button" className="sheet-btn" disabled={status.kind !== 'ready'}
            aria-label={m.useFeature(definition.name)}
            onClick={() => updateCharacter((current) => spendElement(current, definition.id))}>
            {cost ? t.useFor(cost.amount, cost.resource) : t.use}
          </button>
          {coolingDown && <button type="button" className="sheet-btn"
            onClick={() => updateCharacter((current) => markReady(current, definition.id))}>{t.markReady}</button>}
          {used > 0 && <button type="button" className="sheet-btn" aria-label={t.undoUse(definition.name)}
            onClick={() => updateCharacter((current) => restoreUse(current, definition.id))}>{t.undo}</button>}
        </div>
      )}
    </li>
  )
}
