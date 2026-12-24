import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalRollHistoryStorage } from './rollHistoryStorage'

const TEST_KEY = 'test_dice_roll_history'

describe('localRollHistoryStorage', () => {
  beforeEach(() => {
    window.localStorage.removeItem(TEST_KEY)
  })

  it('returns an empty list when storage is empty or corrupted', () => {
    const storage = createLocalRollHistoryStorage(5, TEST_KEY)
    expect(storage.load()).toEqual([])

    window.localStorage.setItem(TEST_KEY, '{broken')
    expect(storage.load()).toEqual([])
  })

  it('appends newest entries first, trims to maxEntries, and clears', () => {
    const storage = createLocalRollHistoryStorage(2, TEST_KEY)
    storage.append({ id: '1', timestamp: 100, notation: '1d6', total: 4 })
    storage.append({ id: '2', timestamp: 200, notation: '1d20', total: 17 })
    const result = storage.append({ id: '3', timestamp: 300, notation: '2d6', total: 9 })

    expect(result.map((e) => e.id)).toEqual(['3', '2'])
    expect(storage.load().map((e) => e.id)).toEqual(['3', '2'])

    storage.clear()
    expect(storage.load()).toEqual([])
  })

  it('keeps known grades and drops unknown ones without losing the entry', () => {
    const base = { timestamp: 100, notation: '1d20', total: 20 }
    window.localStorage.setItem(TEST_KEY, JSON.stringify([
      { ...base, id: 'graded', grade: 'crit-success' },
      { ...base, id: 'unknown', grade: 'legendary' },
      { ...base, id: 'old' },
    ]))

    expect(createLocalRollHistoryStorage(5, TEST_KEY).load()).toEqual([
      { ...base, id: 'graded', grade: 'crit-success' },
      { ...base, id: 'unknown' },
      { ...base, id: 'old' },
    ])
  })
})
