import mobileBackground from '../ui/assets/rpg/mobile-background.webp'
import desktopBackground from '../ui/assets/rpg/desktop-background.webp'
import header from '../ui/assets/rpg/header.webp'
import crest from '../ui/assets/rpg/crest.webp'
import divider from '../ui/assets/rpg/divider.webp'
import portrait from '../ui/assets/rpg/portrait-placeholder.webp'
import { RPG_CLASS_BANNERS } from './rpgClassBanners'
import { RPG_CLASS_BACKGROUNDS } from './rpgClassBackgrounds'
import type { ThemeAssets } from './theme.types'

export const FANTASY_ASSETS: ThemeAssets = {
  mobileBackground,
  desktopBackground,
  header,
  crest,
  divider,
  portrait,
  portraitScale: 1.3,
  portraitPosition: 'center 18%',
  classBanners: RPG_CLASS_BANNERS,
  classCardBackgrounds: RPG_CLASS_BACKGROUNDS,
}
