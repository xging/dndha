import type { ReactNode } from 'react'
import { ClassicThemeScope } from '../../../shared/theme/ThemeProvider'
import '../../../shared/ui/tokens/tokens.css'
import '../../../shared/ui/tokens/rpg-tokens.css'

export const CharacterTheme = ({ children }: { children: ReactNode }) => (
  <ClassicThemeScope>{children}</ClassicThemeScope>
)
