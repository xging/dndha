import { useEffect, useReducer, useRef, useState } from 'react'
import { SUPPORTED_DICE, MAX_DICE_COUNT, getSelectedDiceCount } from '../domain/dice'
import { calculateTotal, selectionToEngineRollObjects } from '../domain/roll'
import { createInitialDiceRollerState, diceRollerReducer } from '../model/diceRollerReducer'
import { createDiceEngineAdapter } from '../engine/diceEngineAdapter'
import type { DiceEngineAdapter, DiceThemeName } from '../engine/diceEngineTypes'
import { formatDiceSelection, getDiceBoxScale } from './diceRollerPresentation'
import { DiceIcon } from './DiceIcon'
import { DiceSkinPicker } from './DiceSkinPicker'
import { DEFAULT_DICE_THEME, DEFAULT_TABLE_FIELD, type TableField } from './diceSkins'
import './DiceRoller.css'

const RESULT_REVEAL_DELAY = 250
const RESULT_DISMISS_DELAY = 300

export type DiceRollerProps = {
  adapter?: DiceEngineAdapter
}

export function DiceRoller({ adapter: injectedAdapter }: DiceRollerProps) {
  const [state, dispatch] = useReducer(diceRollerReducer, undefined, createInitialDiceRollerState)
  const [resultReveal, setResultReveal] = useState<'hidden' | 'revealing' | 'visible' | 'hiding'>('hidden')
  const [isPreparingRoll, setIsPreparingRoll] = useState(false)
  const [diceTheme, setDiceTheme] = useState<DiceThemeName>(DEFAULT_DICE_THEME)
  const [pendingTheme, setPendingTheme] = useState<DiceThemeName | null>(null)
  const [skinError, setSkinError] = useState<string | null>(null)
  const [tableField, setTableField] = useState<TableField>(DEFAULT_TABLE_FIELD)
  const arenaRef = useRef<HTMLDivElement>(null)
  const adapterRef = useRef<DiceEngineAdapter | null>(injectedAdapter ?? null)
  const rollPendingRef = useRef(false)
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rollStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const selectedCount = getSelectedDiceCount(state.selection)

  useEffect(() => {
    const arena = arenaRef.current
    if (!arena) return

    const adapter = injectedAdapter ?? createDiceEngineAdapter({ container: arena })
    adapterRef.current = adapter
    dispatch({ type: 'initializing' })

    adapter.initialize().then(
      () => dispatch({ type: 'ready' }),
      (error: unknown) => {
        const message = error instanceof Error ? error.message : 'Dice Engine initialization failed'
        dispatch({ type: 'error', message })
      },
    )

    const resizeObserver = new ResizeObserver(() => adapter.resize())
    resizeObserver.observe(arena)

    return () => {
      resizeObserver.disconnect()
      if (revealTimerRef.current !== null) clearTimeout(revealTimerRef.current)
      if (rollStartTimerRef.current !== null) clearTimeout(rollStartTimerRef.current)
      adapter.dispose()
      adapterRef.current = null
    }
  }, [injectedAdapter])

  const canChangeSelection =
    (state.rollState === 'Idle' || state.rollState === 'Completed')
    && !isPreparingRoll
    && pendingTheme === null

  const runRoll = async (adapter: DiceEngineAdapter) => {
    setIsPreparingRoll(false)
    setResultReveal('hidden')
    dispatch({ type: 'rolling' })
    try {
      const arena = arenaRef.current
      if (!arena) throw new Error('Dice Arena is unavailable')
      const { width, height } = arena.getBoundingClientRect()
      await adapter.setScale(getDiceBoxScale({ width, height }, selectedCount))
      const results = await adapter.roll(selectionToEngineRollObjects(state.selection))
      dispatch({ type: 'completed', results })
      setResultReveal('revealing')
      revealTimerRef.current = setTimeout(() => {
        revealTimerRef.current = null
        setResultReveal('visible')
      }, RESULT_REVEAL_DELAY)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Dice roll failed'
      setResultReveal('hidden')
      dispatch({ type: 'error', message })
    } finally {
      rollPendingRef.current = false
    }
  }

  const handleRoll = () => {
    const adapter = adapterRef.current
    if (!canChangeSelection || selectedCount === 0 || !adapter || rollPendingRef.current) return

    rollPendingRef.current = true
    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }

    if (state.results.length > 0 && resultReveal !== 'hidden') {
      setResultReveal('hiding')
      setIsPreparingRoll(true)
      rollStartTimerRef.current = setTimeout(() => {
        rollStartTimerRef.current = null
        void runRoll(adapter)
      }, RESULT_DISMISS_DELAY)
      return
    }

    void runRoll(adapter)
  }

  const handleClear = () => {
    if (!canChangeSelection) return
    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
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
    if (!adapter || !canChangeSelection || nextTheme === diceTheme) return

    if (revealTimerRef.current !== null) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    setSkinError(null)
    setPendingTheme(nextTheme)
    try {
      await adapter.setTheme(nextTheme)
      setDiceTheme(nextTheme)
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

  const total = state.results.length > 0 ? calculateTotal(state.results) : null
  const selectionSummary = formatDiceSelection(state.selection)
  const atLimit = selectedCount >= MAX_DICE_COUNT
  const isRollingNow = state.rollState === 'Rolling' || isPreparingRoll

  return (
    <main className="dice-roller" aria-label="Dice Roller">
      <section className="dice-arena-section" aria-label="Dice arena">
        <div
          id="dice-arena"
          ref={arenaRef}
          className={`dice-arena dice-arena-field-${tableField}`}
          aria-label="3D dice visualization"
        />

        <DiceSkinPicker
          theme={diceTheme}
          pendingTheme={pendingTheme}
          field={tableField}
          themeDisabled={!canChangeSelection}
          error={skinError}
          onThemeSelect={(nextTheme) => void handleThemeSelect(nextTheme)}
          onFieldSelect={setTableField}
        />

        {total !== null && (
          <div
            className={`dice-result-reveal is-${resultReveal}`}
            aria-hidden={resultReveal !== 'visible'}
          >
            <div className="dice-result-content" aria-live="polite">
              <span className="dice-result-label">Total result</span>
              <strong className="dice-result-total">{total}</strong>
            </div>
          </div>
        )}

        {state.rollState === 'Error' && (
          <p className="dice-error" role="alert">{state.errorMessage}</p>
        )}
      </section>

      <section className="dice-dock" aria-label="Dice dock">
        <p className={`dice-summary${selectionSummary ? '' : ' is-empty'}`} aria-live="polite">
          {selectionSummary || 'Выберите кубики'}
        </p>

        <div className="dice-selector" role="group" aria-label="Dice types">
          {SUPPORTED_DICE.map((dice) => {
            const quantity = state.selection[dice]
            const isSelected = quantity > 0
            return (
              <div className={`dice-slot${isSelected ? ' is-selected' : ''}`} key={dice}>
                <button
                  type="button"
                  className="dice-add"
                  aria-label={`Add ${dice}`}
                  aria-pressed={isSelected}
                  disabled={!canChangeSelection || atLimit}
                  onClick={() => dispatch({ type: 'add', dice })}
                >
                  <DiceIcon type={dice} className="dice-icon" />
                  <span className="dice-label">{dice.toUpperCase()}</span>
                </button>
                <output className="dice-quantity" aria-label={`${dice} quantity`}>
                  {quantity}
                </output>
                <button
                  type="button"
                  className="dice-remove"
                  aria-label={`Remove ${dice}`}
                  disabled={!canChangeSelection || quantity === 0}
                  onClick={() => dispatch({ type: 'remove', dice })}
                >
                  −
                </button>
              </div>
            )
          })}
        </div>

        <div className="dice-actions">
          <button
            type="button"
            className="dice-clear"
            onClick={handleClear}
            disabled={!canChangeSelection || selectedCount === 0}
          >
            Clear Selection
          </button>
          <button
            type="button"
            className="dice-roll"
            onClick={handleRoll}
            disabled={
              state.rollState === 'Initializing'
              || state.rollState === 'Rolling'
              || state.rollState === 'Error'
              || isPreparingRoll
              || pendingTheme !== null
              || selectedCount === 0
            }
          >
            {isRollingNow ? 'Rolling…' : 'Roll Dice'}
          </button>
        </div>
      </section>
    </main>
  )
}
