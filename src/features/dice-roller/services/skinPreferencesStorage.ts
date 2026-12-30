import { DICE_THEME_NAMES, type DiceThemeName } from '../engine/diceEngineTypes'
import { DEFAULT_DICE_THEME, DEFAULT_TABLE_FIELD, TABLE_FIELDS, type TableField } from '../ui/diceSkins'
import { DEFAULT_UI_SKIN, UI_SKINS, type UiSkin } from '../ui/skins'

export type SkinPreferences = {
  diceTheme: DiceThemeName
  tableField: TableField
  uiSkin: UiSkin
  soundEnabled: boolean
  shakeEnabled?: boolean
}

export type SkinPreferencesStorage = {
  load: () => SkinPreferences
  save: (preferences: SkinPreferences) => void
}

export const DEFAULT_SKIN_PREFERENCES: SkinPreferences = {
  diceTheme: DEFAULT_DICE_THEME,
  tableField: DEFAULT_TABLE_FIELD,
  uiSkin: DEFAULT_UI_SKIN,
  soundEnabled: true,
  shakeEnabled: false,
}

const COOKIE_NAME = 'dnd_dice_skins'
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

const isValidDiceTheme = (value: unknown): value is DiceThemeName => {
  return typeof value === 'string' && (DICE_THEME_NAMES as readonly string[]).includes(value)
}

const isValidTableField = (value: unknown): value is TableField => {
  return typeof value === 'string' && (TABLE_FIELDS as readonly string[]).includes(value)
}

const isValidUiSkin = (value: unknown): value is UiSkin => {
  return typeof value === 'string' && (UI_SKINS as readonly string[]).includes(value)
}

const readCookieValue = (cookieString: string, name: string): string | null => {
  const prefix = `${name}=`
  const parts = cookieString.split(';')
  for (const rawPart of parts) {
    const part = rawPart.trim()
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length))
    }
  }
  return null
}

export const createCookieSkinStorage = (cookieName = COOKIE_NAME): SkinPreferencesStorage => {
  return {
    load(): SkinPreferences {
      if (typeof document === 'undefined') return { ...DEFAULT_SKIN_PREFERENCES }
      try {
        const raw = readCookieValue(document.cookie, cookieName)
        if (!raw) return { ...DEFAULT_SKIN_PREFERENCES }
        const parsed = JSON.parse(raw) as Record<string, unknown>
        return {
          diceTheme: isValidDiceTheme(parsed.diceTheme)
            ? parsed.diceTheme
            : DEFAULT_SKIN_PREFERENCES.diceTheme,
          tableField: isValidTableField(parsed.tableField)
            ? parsed.tableField
            : DEFAULT_SKIN_PREFERENCES.tableField,
          uiSkin: isValidUiSkin(parsed.uiSkin)
            ? parsed.uiSkin
            : DEFAULT_SKIN_PREFERENCES.uiSkin,
          soundEnabled: typeof parsed.soundEnabled === 'boolean'
            ? parsed.soundEnabled
            : DEFAULT_SKIN_PREFERENCES.soundEnabled,
          shakeEnabled: typeof parsed.shakeEnabled === 'boolean'
            ? parsed.shakeEnabled
            : DEFAULT_SKIN_PREFERENCES.shakeEnabled,
        }
      } catch {
        return { ...DEFAULT_SKIN_PREFERENCES }
      }
    },

    save(preferences: SkinPreferences): void {
      if (typeof document === 'undefined') return
      try {
        const encoded = encodeURIComponent(JSON.stringify(preferences))
        document.cookie = `${cookieName}=${encoded}; Max-Age=${ONE_YEAR_SECONDS}; Path=/; SameSite=Lax`
      } catch {
        // Ignore cookie write errors in restricted browser environments.
      }
    },
  }
}
