import { Button } from '@/design-system'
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
      <div className="character-list-header-actions">
        <SettingsButton />
        {headerActions}
        {onCreate && (
          <Button className="character-list-create" onClick={onCreate} decorator="+" isAnimated>
            {m.newCharacter}
          </Button>
        )}
      </div>
    </header>
  )
}
