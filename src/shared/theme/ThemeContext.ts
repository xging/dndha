import { createContext, useContext } from 'react'
import type { ThemeDefinition } from './theme.types'

export type ThemeContextValue = {
  theme: ThemeDefinition
  themes: readonly ThemeDefinition[]
  setTheme: (id: string) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
export const useTheme = () => useContext(ThemeContext)
