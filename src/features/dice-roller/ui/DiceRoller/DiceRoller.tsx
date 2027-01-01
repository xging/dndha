import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MAX_DICE_COUNT, getSelectedDiceCount, type DiceType } from '../../domain/dice'
import { calculateTotal, selectionToEngineRollObjects } from '../../domain/roll'
import { gradeRoll, isCriticalGrade, type RollGrade } from '../../domain/rollGrade'
import { createInitialDiceRollerState, diceRollerReducer } from '../../model/diceRollerReducer'
import type { DiceEngineAdapter, DiceThemeName } from '../../engine/diceEngineTypes'
import { useDiceEngine } from '../../hooks/useDiceEngine'
import { createWebAudioDiceSound, type DiceSoundPlayer } from '../../services/diceSoundPlayer'
import {
  attachPhoneShakeListener,
  requestMotionPermission,
} from '../../services/phoneShakeDetector'
import {
  createLocalRollHistoryStorage,
  type RollHistoryEntry,
  type RollHistoryStorage,
} from '../../services/rollHistoryStorage'
import {
  createCookieSkinStorage,
  type SkinPreferences,
  type SkinPreferencesStorage,
} from '../../services/skinPreferencesStorage'
import { formatDiceSelection, getDiceBoxScale } from '../diceRollerPresentation'
import { DEFAULT_DICE_THEME, getTableFieldDefinition, type TableField } from '../diceSkins'
import { DiceArena } from '../DiceArena'
import { DiceDock } from '../DiceDock'
import { DiceSkinPicker } from '../DiceSkinPicker'
import { ResultOverlay, type ResultRevealPhase } from '../ResultOverlay'
import { RollHistoryPanel } from '../RollHistoryPanel'
import { getUiSkin, skinStyle, type UiSkin } from '../skins'
import { useTheme } from '../../../../shared/theme/ThemeContext'
import { Icon } from '../../../../shared/ui/components/Icon/Icon'
import '../../../../shared/theme/dice-effects.css'
import './DiceRoller.css'

const RESULT_REVEAL_DELAY = 250
const RESULT_DISMISS_DELAY = 300
const RESULT_AUTO_DISMISS_DELAY = 2000
// A critical is the moment to enjoy (or mourn), so it stays longer.
const CRITICAL_AUTO_DISMISS_DELAY = 3200

const GRADE_VIBRATION: Partial<Record<RollGrade, number[]>> = {
  'crit-success': [35, 50, 35, 50, 90],
  'crit-fail': [220],
}

export type DiceRollerProps = {
  adapter?: DiceEngineAdapter
  skinStorage?: SkinPreferencesStorage
  historyStorage?: RollHistoryStorage
  soundPlayer?: DiceSoundPlayer
  onRollCompleted?: (payload: {
    dice: DiceType[]
    results: number[]
    total: number
    grade: RollGrade | null
  }) => void
  extraSettingsSlot?: ReactNode
  onHome?: () => void
  homeLabel?: string
}

export const DiceRoller = ({
  adapter: injectedAdapter,
  skinStorage: injectedSkinStorage,
  historyStorage: injectedHistoryStorage,
  soundPlayer: injectedSoundPlayer,
  onRollCompleted,
  extraSettingsSlot,
  onHome,
  homeLabel = 'Home',
}: DiceRollerProps) => {
  const skinStorage = useMemo(
    () => injectedSkinStorage ?? createCookieSkinStorage(),
    [injectedSkinStorage],
  )
  const historyStorage = useMemo(
    () => injectedHistoryStorage ?? createLocalRollHistoryStorage(),
    [injectedHistoryStorage],
  )
  const [preferences, setPreferences] = useState<SkinPreferences>(() => skinStorage.load())
  const globalTheme = useTheme()
  const soundPlayer = useMemo(
    () => injectedSoundPlayer ?? createWebAudioDiceSound(preferences.soundEnabled),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [injectedSoundPlayer],
  )

  const [state, dispatch] = useReducer(diceRollerReducer, undefined, createInitialDiceRollerState)
  const [resultReveal, setResultReveal] = useState<ResultRevealPhase>('hidden')
  const [isPreparingRoll, setIsPreparingRoll] = useState(false)
  const [pendingTheme, setPendingTheme] = useState<DiceThemeName | null>(null)
  const [skinError, setSkinError] = useState<string | null>(null)
  const [history, setHistory] = useState<RollHistoryEntry[]>(() => historyStorage.load())
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isShaking, setIsShaking] = useState(false)

  const arenaRef = useRef<HTMLDivElement>(null)
  const rollPendingRef = useRef(false)
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const autoDismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rollStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const selectedCount = getSelectedDiceCount(state.selection)

  const updatePreferences = useCallback(
    (patch: Partial<SkinPreferences>) => {
      setPreferences((current) => {
        const next = { ...current, ...patch, uiSkin: patch.uiSkin ?? globalTheme?.theme.id ?? current.uiSkin }
        skinStorage.save(next)
        return next
      })
    },
    [skinStorage, globalTheme?.theme.id],
  )

  useEffect(() => {
    soundPlayer.setEnabled(preferences.soundEnabled)
  }, [soundPlayer, preferences.soundEnabled])

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) clearTimeout(revealTimerRef.current)
      if (autoDismissTimerRef.current !== null) clearTimeout(autoDismissTimerRef.current)
      if (rollStartTimerRef.current !== null) clearTimeout(rollStartTimerRef.current)
    }
  }, [])

  const adapterRef = useDiceEngine({
    arenaRef,
    injectedAdapter,
    initialTheme: preferences.diceTheme,
    onInitializing: () => dispatch({ type: 'initializing' }),
    onReady: () => dispatch({ type: 'ready' }),
    onError: (message) => dispatch({ type: 'error', message }),
    onThemeFallback: () => updatePreferences({ diceTheme: DEFAULT_DICE_THEME }),
  })

  const tableField = preferences.tableField

  // Each die that comes to rest produces a short tap, and physics impacts play collision sounds.
  useEffect(() => {
    const adapter = adapterRef.current
    const unsubscribeSettled = adapter?.onDieSettled?.(() => {
      soundPlayer.playDieSettled({ surface: tableField })
    })
    const unsubscribeCollision = adapter?.onCollision?.(({ force }) => {
      soundPlayer.playDieCollision?.({ force, surface: tableField })
    })
    return () => {
      unsubscribeSettled?.()
      unsubscribeCollision?.()
    }
  }, [adapterRef, injectedAdapter, soundPlayer, tableField])

  const canChangeSelection =
    (state.rollState === 'Idle' || state.rollState === 'Completed')
    && !isPreparingRoll
    && pendingTheme === null

  const runRoll = async (adapter: DiceEngineAdapter, throwVector?: { x: number; z: number }) => {
    setIsPreparingRoll(false)
    setResultReveal('hidden')
    dispatch({ type: 'rolling' })
    soundPlayer.playRollStart({ diceCount: selectedCount, surface: preferences.tableField })
    const notation = formatDiceSelection(state.selection)
    try {
      const arena = arenaRef.current
      if (!arena) throw new Error('Dice Arena is unavailable')
      const { width, height } = arena.getBoundingClientRect()
      await adapter.setScale(getDiceBoxScale({ width, height }, selectedCount))
      const results = throwVector
        ? await adapter.roll(selectionToEngineRollObjects(state.selection), { throwVector })
        : await adapter.roll(selectionToEngineRollObjects(state.selection))
      const rollTotal = calculateTotal(results)
      const grade = gradeRoll(results)
      const nextHistory = historyStorage.append({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        notation,
        total: rollTotal,
        values: results.map((item) => item.value),
        ...(grade ? { grade } : {}),
      })
      setHistory(nextHistory)
      dispatch({ type: 'completed', results })
      setResultReveal('revealing')
      revealTimerRef.current = setTimeout(() => {
        revealTimerRef.current = null
        setResultReveal('visible')
        onRollCompleted?.({
          dice: results.map((item) => item.type),
          results: results.map((item) => item.value),
          total: rollTotal,
          grade,
        })
        if (grade) {
          soundPlayer.playRollGrade?.(grade)
          const vibration = GRADE_VIBRATION[grade]
          if (vibration && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(vibration)
          }
        }
        autoDismissTimerRef.current = setTimeout(() => {
          autoDismissTimerRef.current = null
          setResultReveal('hidden')
        }, isCriticalGrade(grade) ? CRITICAL_AUTO_DISMISS_DELAY : RESULT_AUTO_DISMISS_DELAY)
      }, RESULT_REVEAL_DELAY)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Dice roll failed'
      setResultReveal('hidden')
      dispatch({ type: 'error', message })
    } finally {
      rollPendingRef.current = false
    }
  }

  const handleRoll = (throwVector?: { x: number; z: number }) => {
    const adapter = adapterRef.current
    if (!canChangeSelection || selectedCount === 0 || !adapter || rollPendingRef.current || isHistoryOpen) return
    const vector = throwVector && typeof throwVector.x === 'number' && typeof throwVector.z === 'number'
      ? throwVector
      : undefined

    // Unlock Web Audio synchronously inside the click gesture before any setTimeout.
    soundPlayer.unlock?.()
    rollPendingRef.current = true
    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (autoDismissTimerRef.current !== null) {
      clearTimeout(autoDismissTimerRef.current)
      autoDismissTimerRef.current = null
    }

    if (state.results.length > 0 && resultReveal !== 'hidden') {
      setResultReveal('hiding')
      setIsPreparingRoll(true)
      rollStartTimerRef.current = setTimeout(() => {
        rollStartTimerRef.current = null
        void runRoll(adapter, vector)
      }, RESULT_DISMISS_DELAY)
      return
    }

    void runRoll(adapter, vector)
  }

  const handleClear = () => {
    if (!canChangeSelection) return
    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (autoDismissTimerRef.current !== null) {
      clearTimeout(autoDismissTimerRef.current)
      autoDismissTimerRef.current = null
    }
    if (rollStartTimerRef.current !== null) {
      clearTimeout(rollStartTimerRef.current)
      rollStartTimerRef.current = null
    }
    setResultReveal('hidden')
    adapterRef.current?.clear()
    dispatch({ type: 'clear' })
  }

  const handleThemeSelect = async (nextTheme: DiceThemeName) => {
    const adapter = adapterRef.current
    if (!adapter || !canChangeSelection || nextTheme === preferences.diceTheme) return

    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (autoDismissTimerRef.current !== null) {
      clearTimeout(autoDismissTimerRef.current)
      autoDismissTimerRef.current = null
    }
    setSkinError(null)
    setPendingTheme(nextTheme)
    try {
      await adapter.setTheme(nextTheme)
      updatePreferences({ diceTheme: nextTheme })
      if (state.results.length > 0) {
        setResultReveal('hidden')
        dispatch({ type: 'resetResults' })
      }
    } catch (error) {
      setSkinError(error instanceof Error ? error.message : 'Dice theme could not be changed')
    } finally {
      setPendingTheme(null)
    }
  }

  const handleFieldSelect = (tableField: TableField) => updatePreferences({ tableField })
  const handleUiSkinSelect = (uiSkin: UiSkin) => {
    globalTheme?.setTheme(uiSkin)
    updatePreferences({ uiSkin })
  }
  const handleSoundToggle = (soundEnabled: boolean) => updatePreferences({ soundEnabled })
  const handleShakeToggle = async (shakeEnabled: boolean) => {
    setSkinError(null)
    if (!shakeEnabled) {
      updatePreferences({ shakeEnabled: false })
      return
    }
    const permission = await requestMotionPermission()
    if (permission === 'denied') {
      setSkinError('Motion sensor permission was denied')
      updatePreferences({ shakeEnabled: false })
      return
    }
    updatePreferences({ shakeEnabled: true })
  }

  const handleClearHistory = () => {
    historyStorage.clear()
    setHistory([])
  }

  const handleAddDie = (dice: DiceType) => {
    soundPlayer.unlock?.()
    dispatch({ type: 'add', dice })
  }
  const handleRemoveDie = (dice: DiceType) => dispatch({ type: 'remove', dice })

  const total = state.results.length > 0 ? calculateTotal(state.results) : null
  const resultValues = useMemo(() => state.results.map((item) => item.value), [state.results])
  const resultGrade = useMemo(() => gradeRoll(state.results), [state.results])
  const selectionSummary = formatDiceSelection(state.selection)
  const atLimit = selectedCount >= MAX_DICE_COUNT
  const isRollingNow = state.rollState === 'Rolling' || isPreparingRoll
  const skin = getUiSkin(globalTheme?.theme.id ?? preferences.uiSkin)
  const labels = skin.labels
  const rollDisabled =
    state.rollState === 'Initializing'
    || state.rollState === 'Rolling'
    || state.rollState === 'Error'
    || isPreparingRoll
    || pendingTheme !== null
    || selectedCount === 0
    || isHistoryOpen

  const handleRollRef = useRef(handleRoll)
  useEffect(() => {
    handleRollRef.current = handleRoll
  })

  const shakeEnabled = Boolean(preferences.shakeEnabled)
  const isHoldingRef = useRef(false)
  const didShakeWhileHoldingRef = useRef(false)

  useEffect(() => {
    if (!shakeEnabled || rollDisabled) {
      isHoldingRef.current = false
      didShakeWhileHoldingRef.current = false
      return
    }

    const handleHoldStart = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('button, a, input, [role="dialog"]')) return
      if (isHoldingRef.current) return
      isHoldingRef.current = true
      didShakeWhileHoldingRef.current = false
      soundPlayer.unlock?.()
    }

    const handleHoldEnd = () => {
      if (!isHoldingRef.current) return
      const shouldRoll = didShakeWhileHoldingRef.current
      isHoldingRef.current = false
      didShakeWhileHoldingRef.current = false
      setIsShaking(false)
      if (shouldRoll) {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(35)
        }
        handleRollRef.current()
      }
    }

    window.addEventListener('pointerdown', handleHoldStart)
    window.addEventListener('pointerup', handleHoldEnd)
    window.addEventListener('pointercancel', handleHoldEnd)
    window.addEventListener('touchstart', handleHoldStart, { passive: true })
    window.addEventListener('touchend', handleHoldEnd, { passive: true })
    window.addEventListener('touchcancel', handleHoldEnd, { passive: true })

    const detachShake = attachPhoneShakeListener({
      manualReleaseOnly: true,
      onShakeStart: () => {
        if (!isHoldingRef.current) return
        didShakeWhileHoldingRef.current = true
        setIsShaking(true)
      },
      onShakeTick: (intensity) => {
        if (!isHoldingRef.current) return
        didShakeWhileHoldingRef.current = true
        setIsShaking(true)
        soundPlayer.playCupRattle?.({ diceCount: selectedCount, intensity })
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(18)
        }
      },
      onShakeCancel: () => {
        if (!isHoldingRef.current) {
          setIsShaking(false)
        }
      },
    })

    return () => {
      window.removeEventListener('pointerdown', handleHoldStart)
      window.removeEventListener('pointerup', handleHoldEnd)
      window.removeEventListener('pointercancel', handleHoldEnd)
      window.removeEventListener('touchstart', handleHoldStart)
      window.removeEventListener('touchend', handleHoldEnd)
      window.removeEventListener('touchcancel', handleHoldEnd)
      detachShake()
    }
  }, [shakeEnabled, rollDisabled, selectedCount, soundPlayer])

  const fieldDefinition = getTableFieldDefinition(preferences.tableField)

  return (
    <main
      className={`dice-roller dice-roller--${skin.id} dice-arena-field-${preferences.tableField}`}
      style={{
        ...skinStyle(skin),
        '--dice-field-bg-color': 'backgroundColor' in fieldDefinition ? fieldDefinition.backgroundColor : undefined,
        '--dice-field-bg': 'backgroundImage' in fieldDefinition ? fieldDefinition.backgroundImage : undefined,
        '--dice-field-bg-mobile':
          'backgroundImageMobile' in fieldDefinition ? fieldDefinition.backgroundImageMobile : undefined,
      } as CSSProperties}
      aria-label="Dice Roller"
    >
      <DiceArena
        arenaRef={arenaRef}
        field={preferences.tableField}
        errorMessage={state.rollState === 'Error' ? state.errorMessage : null}
        onSwipeRoll={(vector) => handleRoll(vector)}
      >
        {onHome && (
          <button type="button" className="dice-icon-btn dice-home" aria-label={homeLabel} title={homeLabel} onClick={onHome}>
            <Icon name="home" />
          </button>
        )}
        <ResultOverlay
          total={total}
          values={resultValues}
          phase={resultReveal}
          label={labels.resultLabel}
          dismissLabel={labels.dismissResult}
          grade={resultGrade}
          gradeLabel={resultGrade ? labels.grades[resultGrade] : null}
          onDismiss={() => {
            if (autoDismissTimerRef.current !== null) {
              clearTimeout(autoDismissTimerRef.current)
              autoDismissTimerRef.current = null
            }
            setResultReveal('hidden')
          }}
        />

        {isShaking && shakeEnabled && !rollDisabled && (
          <div className="dice-cup-indicator" aria-live="polite">
            <span className="dice-cup-badge">{selectionSummary}</span>
          </div>
        )}
      </DiceArena>

      <div className="dice-controls-stack">
        <DiceDock
          selection={state.selection}
          selectionSummary={selectionSummary}
          selectedCount={selectedCount}
          atLimit={atLimit}
          canChangeSelection={canChangeSelection}
          rollDisabled={rollDisabled}
          isRollingNow={isRollingNow}
          labels={labels}
          settingsSlot={(
            <DiceSkinPicker
              theme={preferences.diceTheme}
              pendingTheme={pendingTheme}
              field={preferences.tableField}
              uiSkin={skin.id}
              labels={labels}
              soundEnabled={preferences.soundEnabled}
              shakeEnabled={shakeEnabled}
              themeDisabled={!canChangeSelection}
              error={skinError}
              onThemeSelect={(nextTheme) => void handleThemeSelect(nextTheme)}
              onFieldSelect={handleFieldSelect}
              onUiSkinSelect={handleUiSkinSelect}
              onSoundToggle={handleSoundToggle}
              onShakeToggle={(next) => void handleShakeToggle(next)}
              extraSettingsSlot={extraSettingsSlot}
            />
          )}
          onAdd={handleAddDie}
          onRemove={handleRemoveDie}
          onClear={handleClear}
          onRoll={handleRoll}
        />

        <RollHistoryPanel
          entries={history}
          labels={labels}
          isOpen={isHistoryOpen}
          onToggle={() => setIsHistoryOpen((open) => !open)}
          onClear={handleClearHistory}
        />
      </div>
    </main>
  )
}
