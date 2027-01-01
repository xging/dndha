import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { DEFAULT_THEME, findTheme, THEMES } from './theme.registry'
import { ThemeContext } from './ThemeContext'
import type { ThemeDefinition } from './theme.types'
import './assets.css'
import './theme.css'

const STORAGE_KEY = 'dnd_ui_theme'
const LEGACY_COOKIE = 'dnd_dice_skins'
const THEME_EVENT = 'dnd-ui-theme-change'
let transientTheme: ThemeDefinition | null = null

const readInitialTheme = (): ThemeDefinition => {
  if (typeof window === 'undefined') return DEFAULT_THEME
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored !== null) return findTheme(stored) ?? DEFAULT_THEME
    if (transientTheme) return transientTheme
  } catch (error) {
    console.warn('Unable to read the UI theme from local storage.', error)
    if (transientTheme) return transientTheme
  }
  try {
    const cookie = document.cookie.split('; ').find((part) => part.startsWith(`${LEGACY_COOKIE}=`))
    if (cookie) {
      const value: unknown = JSON.parse(decodeURIComponent(cookie.slice(LEGACY_COOKIE.length + 1)))
      if (value && typeof value === 'object' && 'uiSkin' in value && typeof value.uiSkin === 'string') {
        return findTheme(value.uiSkin) ?? DEFAULT_THEME
      }
    }
  } catch (error) {
    console.warn('Unable to read the legacy UI theme.', error)
  }
  return DEFAULT_THEME
}

const themeStyle = (theme: ThemeDefinition): CSSProperties => {
  const { tokens, assets, effects } = theme
  const image = (url?: string) => url ? `url(${JSON.stringify(url)})` : 'none'
  return {
    colorScheme: theme.colorScheme,
    '--theme-bg': tokens.bg,
    '--theme-surface': tokens.surface,
    '--theme-elevated': tokens.surfaceElevated,
    '--theme-text': tokens.text,
    '--theme-muted': tokens.muted,
    '--theme-accent': tokens.accent,
    '--theme-accent-strong': tokens.accentStrong,
    '--theme-on-accent': tokens.accentText,
    '--theme-line': tokens.line,
    '--theme-danger': tokens.error,
    '--theme-font': tokens.font,
    '--theme-background-mobile': image(assets?.mobileBackground),
    '--theme-background-desktop': image(assets?.desktopBackground),
    '--theme-header': image(assets?.header),
    '--theme-crest': image(assets?.crest),
    '--theme-divider': image(assets?.divider),
    '--theme-portrait': image(assets?.portrait),
    '--theme-portrait-scale': assets?.portraitScale ?? 1,
    '--theme-portrait-position': assets?.portraitPosition ?? 'center',
    '--theme-portrait-fallback': assets?.portrait ? 'none' : 'grid',
    '--theme-background-shade': effects?.backgroundShade,
    '--theme-header-shade': effects?.headerShade,
  } as CSSProperties
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setCurrentTheme] = useState(readInitialTheme)

  const setTheme = useCallback((id: string) => {
    const next = findTheme(id)
    if (!next) {
      console.warn(`Unknown UI theme: ${id}`)
      return
    }
    setCurrentTheme(next)
    transientTheme = next
    try {
      window.localStorage.setItem(STORAGE_KEY, next.id)
      transientTheme = null
    } catch (error) {
      console.warn('Unable to save the UI theme to local storage.', error)
    }
    window.dispatchEvent(new CustomEvent<string>(THEME_EVENT, { detail: next.id }))
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        transientTheme = null
        setCurrentTheme(findTheme(event.newValue) ?? DEFAULT_THEME)
      }
    }
    const onThemeChange = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'string') {
        setCurrentTheme(findTheme(event.detail) ?? DEFAULT_THEME)
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener(THEME_EVENT, onThemeChange)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(THEME_EVENT, onThemeChange)
    }
  }, [])

  const value = useMemo(() => ({ theme, themes: THEMES, setTheme }), [theme, setTheme])
  return (
    <ThemeContext.Provider value={value}>
      <div className="theme-root" data-ui-theme={theme.id} data-decorations={theme.decorations ?? 'none'} data-custom-palette={theme.classicSurface ? undefined : 'true'} style={themeStyle(theme)}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export const ClassicThemeScope = ({ children }: { children: ReactNode }) => {
  const theme = findTheme('skin-1')
  if (!theme) throw new Error('The skin-1 theme is not registered')

  const value = {
    theme,
    themes: [theme],
    setTheme: (id: string) => {
      if (id !== theme.id) console.warn('This section uses the fixed skin-1 theme.')
    },
  }
  return (
    <ThemeContext.Provider value={value}>
      <div className="theme-root" data-theme="dark" data-classic-scope="true" data-ui-theme={theme.id}
        data-decorations={theme.decorations ?? 'none'} style={themeStyle(theme)}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}
