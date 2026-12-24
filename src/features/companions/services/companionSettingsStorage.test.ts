import { beforeEach, describe, expect, it } from 'vitest'
import {
  createLocalCompanionSettingsStorage,
  DEFAULT_COMPANION_SETTINGS,
} from './companionSettingsStorage'

const TEST_KEY = 'test_companion_settings'

describe('createLocalCompanionSettingsStorage', () => {
  beforeEach(() => {
    window.localStorage.removeItem(TEST_KEY)
  })

  it('returns defaults when empty or corrupted', () => {
    const storage = createLocalCompanionSettingsStorage(TEST_KEY)
    expect(storage.load()).toEqual(DEFAULT_COMPANION_SETTINGS)

    window.localStorage.setItem(TEST_KEY, '{broken')
    expect(storage.load()).toEqual(DEFAULT_COMPANION_SETTINGS)
  })

  it('persists and restores valid settings', () => {
    const storage = createLocalCompanionSettingsStorage(TEST_KEY)
    storage.save({ frequency: 'rare', locale: 'en' })
    expect(storage.load()).toEqual({ frequency: 'rare', locale: 'en' })
  })
})
