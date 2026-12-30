import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createInitialCompanionState, processCompanionEvent } from '../engine/companionEngine'
import {
  createLocalCompanionSettingsStorage,
  type CompanionSettingsStorage,
} from '../services/companionSettingsStorage'
import type {
  CompanionEvent,
  CompanionFrequency,
  CompanionMessage,
  CompanionSettings,
} from '../types/companion'

export type SnackbarPhase = 'hidden' | 'visible' | 'leaving'

const REVEAL_DELAY_MS = 700
const VISIBLE_DURATION_MS = 4600
const EXIT_DURATION_MS = 260

export type UseCompanionsOptions = {
  storage?: CompanionSettingsStorage
}

export const useCompanions = (options: UseCompanionsOptions = {}) => {
  const storage = useMemo(
    () => options.storage ?? createLocalCompanionSettingsStorage(),
    [options.storage],
  )
  const [settings, setSettings] = useState<CompanionSettings>(() => storage.load())
  const [activeMessage, setActiveMessage] = useState<CompanionMessage | null>(null)
  const [phase, setPhase] = useState<SnackbarPhase>('hidden')

  const engineStateRef = useRef(createInitialCompanionState())
  const activeMessageRef = useRef<CompanionMessage | null>(null)
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = useCallback(() => {
    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  const dismiss = useCallback(() => {
    clearTimers()
    if (!activeMessageRef.current) return
    setPhase('leaving')
    exitTimerRef.current = setTimeout(() => {
      exitTimerRef.current = null
      activeMessageRef.current = null
      setActiveMessage(null)
      setPhase('hidden')
    }, EXIT_DURATION_MS)
  }, [clearTimers])

  const showMessage = useCallback(
    (message: CompanionMessage) => {
      clearTimers()
      activeMessageRef.current = message
      setActiveMessage(message)
      setPhase('visible')
      hideTimerRef.current = setTimeout(() => {
        hideTimerRef.current = null
        dismiss()
      }, VISIBLE_DURATION_MS)
    },
    [clearTimers, dismiss],
  )

  const setFrequency = useCallback(
    (frequency: CompanionFrequency) => {
      setSettings((current) => {
        const next = { ...current, frequency }
        storage.save(next)
        return next
      })
      if (frequency === 'off') {
        dismiss()
      }
    },
    [dismiss, storage],
  )

  const emit = useCallback(
    (event: CompanionEvent) => {
      const result = processCompanionEvent(engineStateRef.current, event, {
        frequency: settings.frequency,
        locale: settings.locale,
      })
      engineStateRef.current = result.state
      const nextMessage = result.message
      if (!nextMessage) return

      // Never queue stale messages: if a snackbar is already visible, only a critical replaces it.
      if (activeMessageRef.current) {
        if (nextMessage.priority !== 'critical') return
        clearTimers()
        setPhase('leaving')
        exitTimerRef.current = setTimeout(() => {
          exitTimerRef.current = null
          showMessage(nextMessage)
        }, EXIT_DURATION_MS)
        return
      }

      clearTimers()
      revealTimerRef.current = setTimeout(() => {
        revealTimerRef.current = null
        showMessage(nextMessage)
      }, REVEAL_DELAY_MS)
    },
    [clearTimers, settings.frequency, settings.locale, showMessage],
  )

  return {
    settings,
    activeMessage,
    phase,
    emit,
    dismiss,
    setFrequency,
  }
}
