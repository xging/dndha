import { RpgMasthead } from '@/design-system'
import { useI18n } from '../../../i18n/useI18n'
import { SettingsButton } from '../../Settings/SettingsButton'
import type { CharacterListProps } from '../CharacterList.types'

export const CharacterListHeader = ({
  headerActions,
}: Pick<CharacterListProps, 'headerActions'>) => {
  const { m } = useI18n()

  return (
    <RpgMasthead title={m.characters}>
      <SettingsButton />
      {headerActions}
    </RpgMasthead>
  )
}
