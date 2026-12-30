import { isRollGrade, type RollGrade } from '../domain/rollGrade'

export type RollHistoryEntry = {
  id: string
  timestamp: number
  notation: string
  total: number
  values?: number[]
  // Missing for rolls without graded dice and for entries saved before grades existed.
  grade?: RollGrade
}

export type RollHistoryStorage = {
  load: () => RollHistoryEntry[]
  append: (entry: RollHistoryEntry) => RollHistoryEntry[]
  clear: () => void
}

const STORAGE_KEY = 'dnd_dice_roll_history'
const DEFAULT_MAX_ENTRIES = 30

const isValidEntry = (value: unknown): value is RollHistoryEntry => {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string'
    && typeof record.timestamp === 'number'
    && Number.isFinite(record.timestamp)
    && typeof record.notation === 'string'
    && typeof record.total === 'number'
    && Number.isFinite(record.total)
  )
}

// An unknown grade must not cost the user the whole entry.
const dropUnknownGrade = (entry: RollHistoryEntry): RollHistoryEntry => {
  if (entry.grade === undefined || isRollGrade(entry.grade)) return entry
  const { grade: _grade, ...rest } = entry
  return rest
}

export const createLocalRollHistoryStorage = (
  maxEntries = DEFAULT_MAX_ENTRIES,
  storageKey = STORAGE_KEY,
): RollHistoryStorage => {
  const load = (): RollHistoryEntry[] => {
    if (typeof window === 'undefined' || !window.localStorage) return []
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (!raw) return []
      const parsed = JSON.parse(raw) as unknown
      if (!Array.isArray(parsed)) return []
      return parsed.filter(isValidEntry).slice(0, maxEntries).map(dropUnknownGrade)
    } catch {
      return []
    }
  }

  const persist = (entries: RollHistoryEntry[]): void => {
    if (typeof window === 'undefined' || !window.localStorage) return
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries))
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }

  return {
    load,
    append(entry: RollHistoryEntry): RollHistoryEntry[] {
      const next = [entry, ...load()].slice(0, maxEntries)
      persist(next)
      return next
    },
    clear(): void {
      if (typeof window === 'undefined' || !window.localStorage) return
      try {
        window.localStorage.removeItem(storageKey)
      } catch {
        // Ignore storage errors.
      }
    },
  }
}
