import { useI18n } from '../../../i18n/useI18n'
import { SettingsButton } from '../../Settings/SettingsButton'
import type { CharacterListProps } from '../CharacterList.types'

export const CharacterListHeader = ({
  headerActions,
  onCreate,
}: Pick<CharacterListProps, 'headerActions' | 'onCreate'>) => {
  const { m } = useI18n()

  return (
    <header className="character-list-header">
      <h1 className="character-list-title">{m.characters}</h1>
      <div className="character-list-header-actions">
        <SettingsButton />
        {headerActions}
        {onCreate && (
          <button type="button" className="character-button is-compact" onClick={onCreate}>
            {m.newCharacter}
          </button>
        )}
      </div>
    </header>
  )
}
