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
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onSavedRef = useRef(onSaved)

  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])

  const persistNow = useCallback(
    async (record: CharacterRecord) => {
      setSaveStatus('saving')
      setSaveError(null)
      try {
        const saved = await repository.save(record)
        if (latestRecordRef.current.id === saved.id) {
          setSaveStatus('saved')
          onSavedRef.current?.(saved)
        }
      } catch (error) {
        setSaveStatus('error')
        setSaveError(error instanceof Error ? error.message : 'Failed to save changes.')
      }
    },
    [repository],
  )

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  const updateCharacter = useCallback(
    (updater: (current: CharacterRecord) => CharacterRecord) => {
      setCharacter((current) => {
        const next = updater(current)
        latestRecordRef.current = next
        setSaveStatus('saving')
        setSaveError(null)
        if (timerRef.current !== null) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          void persistNow(latestRecordRef.current)
        }, AUTOSAVE_DEBOUNCE_MS)
        return next
      })
    },
    [persistNow],
  )

  const retrySave = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    void persistNow(latestRecordRef.current)
  }, [persistNow])

  return {
    character,
    saveStatus,
    saveError,
    updateCharacter,
    retrySave,
  }
}
