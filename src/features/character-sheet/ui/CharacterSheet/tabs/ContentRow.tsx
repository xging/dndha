import { useState } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import { removeFromCharacter } from '../../../domain/characterElements'
import type { GameItemDefinition } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { listLibrary, saveToLibrary } from '../../../services/elementLibrary'
import { InfoPanel } from '../../InfoPanel/InfoPanel'

export const ContentRow = ({ item, metadata, active, removable = true, onOpen, updateCharacter }: {
  item: GameItemDefinition
  metadata?: string
  active?: boolean
  removable?: boolean
  onOpen: () => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) => {
  const { m } = useI18n()
  const t = m.catalog
  const [confirming, setConfirming] = useState(false)
  const [libraryFailed, setLibraryFailed] = useState(false)

  return <li className="content-row">
    <button type="button" className="content-row-main" onClick={onOpen}>
      <span className={`content-row-icon content-row-icon-${item.category}`} aria-hidden="true">
        {item.icon || (item.category === 'spell'
          ? <svg viewBox="0 0 24 24"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" /></svg>
          : <svg viewBox="0 0 24 24"><path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4zM9 12l2 2 4-4" /></svg>)}
      </span>
      <span className="content-row-copy">
        <span className="content-row-title">{item.name}{active && <span className="content-row-active" aria-label={t.active} />}</span>
        {metadata && <span className="content-row-meta">{metadata}</span>}
      </span>
    </button>
    {removable && <button type="button" className="content-row-remove" aria-label={t.removeItem(item.name)}
      onClick={() => setConfirming(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7" /></svg>
    </button>}
    {confirming && <InfoPanel content={{ title: t.confirmRemove(item.name), description: t.removeCharacterOnly }}
      onClose={() => setConfirming(false)}>
      {libraryFailed && <p role="alert">{t.libraryFailed}</p>}
      <div className="free-actions content-confirm-actions">
        <button type="button" className="sheet-btn" onClick={() => {
          if (item.source.kind === 'custom' && !listLibrary().some((entry) => entry.id === item.id) &&
            !saveToLibrary(item)) {
            setLibraryFailed(true)
            return
          }
          updateCharacter((current) => removeFromCharacter(current, item))
          setConfirming(false)
        }}>{t.confirmRemoveAction}</button>
        <button type="button" className="sheet-btn" onClick={() => setConfirming(false)}>{m.cancel}</button>
      </div>
    </InfoPanel>}
  </li>
}
