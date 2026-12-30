import { useState } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import { removeFromCharacter } from '../../../domain/characterElements'
import type { GameItemDefinition } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { listLibrary, saveToLibrary } from '../../../services/elementLibrary'

export const SpellActions = ({ item, onEdit, onCast, updateCharacter }: {
  item: GameItemDefinition
  onEdit: () => void
  onCast?: () => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) => {
  const { m } = useI18n()
  const t = m.catalog
  const [confirming, setConfirming] = useState(false)
  const [libraryFailed, setLibraryFailed] = useState(false)
  return (
    <div className="short-spell-actions">
      {libraryFailed && <span role="alert">{t.libraryFailed}</span>}
      {!confirming ? <>
        {onCast && <button type="button" className="sheet-btn" aria-label={t.castSpell(item.name)} onClick={onCast}>{t.cast}</button>}
        <button type="button" className="sheet-btn" aria-label={t.editItem(item.name)} onClick={onEdit}>{m.edit}</button>
        <button type="button" className="sheet-btn" aria-label={t.removeItem(item.name)}
          onClick={() => setConfirming(true)}>{t.remove}</button>
      </> : <>
        <button type="button" className="sheet-btn" aria-label={t.confirmRemove(item.name)} onClick={() => {
          if (item.source.kind === 'custom' && !listLibrary().some((entry) => entry.id === item.id) &&
            !saveToLibrary(item)) {
            setLibraryFailed(true)
            return
          }
          updateCharacter((current) => removeFromCharacter(current, item))
        }}>{t.confirmRemoveAction}</button>
        <button type="button" className="sheet-btn" onClick={() => setConfirming(false)}>{m.cancel}</button>
      </>}
    </div>
  )
}
