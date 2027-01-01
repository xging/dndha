import { skin1 } from './themes/skin1'
import { skin2 } from './themes/skin2'
import { skin3 } from './themes/skin3'
import { skin4 } from './themes/skin4'
import { skin5 } from './themes/skin5'
import { skin6 } from './themes/skin6'
import { minimalDark } from './themes/minimalDark'
import type { ThemeDefinition } from './theme.types'
import { FANTASY_ASSETS } from './fantasyAssets'

const definitions: readonly ThemeDefinition[] = [skin1, skin2, skin3, skin4, skin5, skin6, minimalDark]
export const THEMES: readonly ThemeDefinition[] = definitions.map((theme) =>
  theme.decorations === 'fantasy' ? { ...theme, assets: theme.assets ?? FANTASY_ASSETS } : theme,
)
export const DEFAULT_THEME = THEMES[0]

export const findTheme = (id: string | null | undefined): ThemeDefinition | undefined =>
  THEMES.find((theme) => theme.id === id)
