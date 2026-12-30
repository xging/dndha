import {
  COMPANION_FREQUENCIES,
  type CompanionFrequency,
  type CompanionSettings,
} from '../types/companion'

const STORAGE_KEY = 'dnd_companion_settings'

export const DEFAULT_COMPANION_SETTINGS: CompanionSettings = {
  frequency: 'balanced',
  locale: 'en',
}

export type CompanionSettingsStorage = {
  load: () => CompanionSettings
  save: (settings: CompanionSettings) => void
}

const isFrequency = (value: unknown): value is CompanionFrequency => {
  return typeof value === 'string' && (COMPANION_FREQUENCIES as readonly string[]).includes(value)
}

export const createLocalCompanionSettingsStorage = (
  storageKey = STORAGE_KEY,
): CompanionSettingsStorage => {
  return {
    load(): CompanionSettings {
      if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_COMPANION_SETTINGS
      try {
        const raw = window.localStorage.getItem(storageKey)
        if (!raw) return DEFAULT_COMPANION_SETTINGS
        const parsed = JSON.parse(raw) as Partial<CompanionSettings>
        return {
          frequency: isFrequency(parsed.frequency) ? parsed.frequency : DEFAULT_COMPANION_SETTINGS.frequency,
          locale: parsed.locale === 'ru' ? 'ru' : 'en',
        }
      } catch {
        return DEFAULT_COMPANION_SETTINGS
      }
    },
    save(settings: CompanionSettings): void {
      if (typeof window === 'undefined' || !window.localStorage) return
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(settings))
      } catch {
        // Ignore storage quota / privacy mode errors.
      }
    },
  }
}
