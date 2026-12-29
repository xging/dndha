import type { CharacterRecord } from '../../domain/character'
import { itemSpellLevel, type GameItemDefinition, type RecoveryEvent } from '../../domain/gameContent'
import { useI18n } from '../../i18n/useI18n'
import { ElementDetails } from './ElementDetails'
import { SpellProgression } from './SpellProgression'
import { ElementUsage } from './ElementUsage'

export function SpellDetails({ character, item, recoveryEvents, hasSlots, onEdit, onCast, updateCharacter }: {
  character: CharacterRecord
  item: GameItemDefinition
  recoveryEvents: readonly RecoveryEvent[]
  hasSlots: boolean
  onEdit: () => void
  onCast: () => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) {
  const { m } = useI18n()
  const t = m.catalog
  const spell = character.spells.find((entry) => entry.spellId === item.id)
  const element = character.elements?.find(({ definition }) => definition.id === item.id)
  const prepared = spell?.prepared ?? element?.prepared ?? false
  const level = itemSpellLevel(item)
  return <div className="content-details">
    <ElementDetails item={item} recoveryEvents={recoveryEvents} />
    <SpellProgression character={character} item={item} upgradeLevel={spell?.upgradeLevel ?? element?.upgradeLevel}
      updateCharacter={updateCharacter} />
    {level !== null && level > 0 && <label className="free-actions">
      <input type="checkbox" checked={prepared} onChange={(event) => {
        const checked = event.target.checked
        updateCharacter((current) => ({
          ...current,
          spells: current.spells.map((entry) => entry.spellId === item.id ? { ...entry, prepared: checked } : entry),
          elements: current.elements?.map((entry) => entry.definition.id === item.id
            ? { ...entry, prepared: checked } : entry),
        }))
      }} />
      {t.prepared}
    </label>}
    <ElementUsage character={character} item={item} updateCharacter={updateCharacter} />
    <div className="free-actions">
      {hasSlots && level !== null && level > 0 && <button type="button" className="sheet-btn" onClick={onCast}>
        {t.castSpell(item.name)}
      </button>}
      <button type="button" className="sheet-btn" onClick={onEdit}>{t.editItem(item.name)}</button>
    </div>
  </div>
}
