import { beforeEach, describe, expect, it } from 'vitest'
import {
  createCookieSkinStorage,
  DEFAULT_SKIN_PREFERENCES,
} from './skinPreferencesStorage'

const TEST_COOKIE = 'test_dice_skins'

const clearCookie = (name: string) => {
  document.cookie = `${name}=; Max-Age=0; Path=/`
}

describe('cookieSkinStorage', () => {
  beforeEach(() => {
    clearCookie(TEST_COOKIE)
  })

  it('returns default preferences when cookie is missing', () => {
    const storage = createCookieSkinStorage(TEST_COOKIE)
    expect(storage.load()).toEqual(DEFAULT_SKIN_PREFERENCES)
  })

  it('persists and reloads valid preferences from document.cookie', () => {
    const storage = createCookieSkinStorage(TEST_COOKIE)
    const prefs = {
      diceTheme: 'rust' as const,
      tableField: 'wilderness' as const,
      uiSkin: 'skin-2' as const,
      soundEnabled: false,
      shakeEnabled: true,
    }

    storage.save(prefs)
    expect(storage.load()).toEqual(prefs)
  })

  it('falls back to defaults for invalid or corrupted cookie values', () => {
    const storage = createCookieSkinStorage(TEST_COOKIE)
    document.cookie = `${TEST_COOKIE}=not-valid-json; Path=/`
    expect(storage.load()).toEqual(DEFAULT_SKIN_PREFERENCES)

    document.cookie = `${TEST_COOKIE}=${encodeURIComponent(
      JSON.stringify({
        diceTheme: 'nonexistent',
        tableField: 'not-a-field',
        uiSkin: 'retro',
        soundEnabled: 'yes',
      }),
    )}; Path=/`
    expect(storage.load()).toEqual(DEFAULT_SKIN_PREFERENCES)
  })
})
