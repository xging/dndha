import { useCallback, useEffect, useRef, useState } from 'react'
import type { CharacterRecord } from '../domain/character'
import type { CharacterRepository } from '../services/characterRepository'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const AUTOSAVE_DEBOUNCE_MS = 450

export function useCharacterSheet(
  initialCharacter: CharacterRecord,
  repository: CharacterRepository,
  onSaved?: (saved: CharacterRecord) => void,
) {
  const [character, setCharacter] = useState<CharacterRecord>(initialCharacter)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)

  const latestRecordRef = useRef<CharacterRecord>(initialCharacter)
  const persistedRecordRef = useRef<CharacterRecord>(initialCharacter)
  const inFlightRef = useRef<Promise<boolean> | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onSavedRef = useRef(onSaved)

  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])

  const flushSave = useCallback((): Promise<boolean> => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (inFlightRef.current) return inFlightRef.current
    if (latestRecordRef.current === persistedRecordRef.current) return Promise.resolve(true)

    setSaveStatus('saving')
    setSaveError(null)
    const savePending = async () => {
      try {
        while (latestRecordRef.current !== persistedRecordRef.current) {
          const record = latestRecordRef.current
          const saved = await repository.save(record)
          persistedRecordRef.current = record
          onSavedRef.current?.(saved)
        }
        setSaveStatus('saved')
        return true
      } catch (error) {
        setSaveStatus('error')
        setSaveError(error instanceof Error ? error.message : 'Failed to save changes.')
        return false
      }
    }
    const pending = savePending().finally(() => { inFlightRef.current = null })
    inFlightRef.current = pending
    return pending
  }, [repository])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  const updateCharacter = useCallback(
    (updater: (current: CharacterRecord) => CharacterRecord) => {
      const current = latestRecordRef.current
      const next = updater(current)
      if (current === next) return
      latestRecordRef.current = next
      setCharacter(next)
      setSaveStatus('saving')
      setSaveError(null)
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => { void flushSave() }, AUTOSAVE_DEBOUNCE_MS)
    },
    [flushSave],
  )

  const retrySave = useCallback(() => {
    void flushSave()
  }, [flushSave])

  return {
    character,
    saveStatus,
    saveError,
    updateCharacter,
    retrySave,
    flushSave,
    getLatestCharacter: () => latestRecordRef.current,
  }
}
