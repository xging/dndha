import { Icon } from '../../components/Icon/Icon'
import { useTheme } from '../../../theme/ThemeContext'
import { RPG_CLASS_BANNERS } from '../../../theme/rpgClassBanners'
import { resolveClassAsset } from '../../../theme/classAssets'
import './RpgClassBanner.css'

export type RpgClassBannerProps = {
  classId?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

export const RpgClassBanner = ({ classId, size = 'sm', className = '' }: RpgClassBannerProps) => {
  const theme = useTheme()
  const banners = theme ? theme.theme.assets?.classBanners : RPG_CLASS_BANNERS
  const source = resolveClassAsset(banners, classId)
  return (
    <span className={`ds-rpg-class-banner ds-rpg-class-banner--${size}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {source ? <img src={source} alt="" /> : <Icon name="characters" />}
    </span>
  )
}
