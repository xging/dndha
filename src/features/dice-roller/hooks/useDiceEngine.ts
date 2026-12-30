import { useEffect, useRef, type RefObject } from 'react'
import { createDiceEngineAdapter } from '../engine/diceEngineAdapter'
import type { DiceEngineAdapter, DiceThemeName } from '../engine/diceEngineTypes'

export type UseDiceEngineOptions = {
  arenaRef: RefObject<HTMLDivElement | null>
  injectedAdapter?: DiceEngineAdapter
  initialTheme: DiceThemeName
  onInitializing: () => void
  onReady: () => void
  onError: (message: string) => void
  onThemeFallback?: () => void
}

export const useDiceEngine = ({
  arenaRef,
  injectedAdapter,
  initialTheme,
  onInitializing,
  onReady,
  onError,
  onThemeFallback,
}: UseDiceEngineOptions): RefObject<DiceEngineAdapter | null> => {
  const adapterRef = useRef<DiceEngineAdapter | null>(injectedAdapter ?? null)
  const initialThemeRef = useRef(initialTheme)
  const callbacksRef = useRef({ onInitializing, onReady, onError, onThemeFallback })
  useEffect(() => {
    callbacksRef.current = { onInitializing, onReady, onError, onThemeFallback }
  })

  useEffect(() => {
    const arena = arenaRef.current
    if (!arena) return

    let active = true
    const adapter = injectedAdapter ?? createDiceEngineAdapter({ container: arena })
    adapterRef.current = adapter
    callbacksRef.current.onInitializing()

    const init = async () => {
      await adapter.initialize()
      if (!active) return
      if (initialThemeRef.current !== 'default') {
        try {
          await adapter.setTheme(initialThemeRef.current)
        } catch {
          if (active) callbacksRef.current.onThemeFallback?.()
        }
      }
      if (active) callbacksRef.current.onReady()
    }

    init().catch((error: unknown) => {
      if (!active) return
      const message = error instanceof Error ? error.message : 'Dice Engine initialization failed'
      callbacksRef.current.onError(message)
    })

    const resizeObserver = new ResizeObserver(() => adapter.resize())
    resizeObserver.observe(arena)

    return () => {
      active = false
      resizeObserver.disconnect()
      adapter.dispose()
      adapterRef.current = null
    }
  }, [arenaRef, injectedAdapter])

  return adapterRef
}
