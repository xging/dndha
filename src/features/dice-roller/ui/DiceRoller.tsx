import { useEffect, useReducer, useRef } from 'react'
import { SUPPORTED_DICE, MAX_DICE_COUNT, getSelectedDiceCount } from '../domain/dice'
import { calculateTotal, selectionToEngineRollObjects } from '../domain/roll'
import { createInitialDiceRollerState, diceRollerReducer } from '../model/diceRollerReducer'
import { createDiceEngineAdapter } from '../engine/diceEngineAdapter'
import type { DiceEngineAdapter } from '../engine/diceEngineTypes'
import './DiceRoller.css'

export type DiceRollerProps = {
  adapter?: DiceEngineAdapter
}

export function DiceRoller({ adapter: injectedAdapter }: DiceRollerProps) {
  const [state, dispatch] = useReducer(diceRollerReducer, undefined, createInitialDiceRollerState)
  const arenaRef = useRef<HTMLDivElement>(null)
  const adapterRef = useRef<DiceEngineAdapter | null>(injectedAdapter ?? null)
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
      adapter.dispose()
      adapterRef.current = null
    }
  }, [injectedAdapter])

  const canChangeSelection =
    state.rollState === 'Idle' || state.rollState === 'Completed'

  const handleRoll = async () => {
    if (!canChangeSelection || selectedCount === 0 || !adapterRef.current) return

    dispatch({ type: 'rolling' })
    try {
      const results = await adapterRef.current.roll(
        selectionToEngineRollObjects(state.selection),
      )
      dispatch({ type: 'completed', results })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Dice roll failed'
      dispatch({ type: 'error', message })
    }
  }

  const handleClear = () => {
    if (!canChangeSelection) return
    adapterRef.current?.clear()
    dispatch({ type: 'clear' })
  }

  return (
    <main className="dice-roller" aria-labelledby="dice-roller-title">
      <section className="dice-arena-section" aria-label="Dice arena">
        <div
          id="dice-arena"
          ref={arenaRef}
          className="dice-arena"
          aria-label="3D dice visualization"
        />
        {state.rollState === 'Error' && (
          <p className="dice-error" role="alert">{state.errorMessage}</p>
        )}
      </section>

      <section className="dice-panel" aria-labelledby="dice-roller-title">
        <div className="dice-panel-heading">
          <div>
            <p className="dice-kicker">Dice Roller</p>
            <h1 id="dice-roller-title">Соберите набор</h1>
          </div>
          <span className="dice-count">{selectedCount}/{MAX_DICE_COUNT}</span>
        </div>

        <div className="dice-selector" aria-label="Dice types">
          {SUPPORTED_DICE.map((dice) => {
            const quantity = state.selection[dice]
            const atLimit = selectedCount >= MAX_DICE_COUNT
            return (
              <article
                className={`dice-choice${quantity > 0 ? ' is-selected' : ''}`}
                key={dice}
              >
                <button
                  type="button"
                  className="dice-add"
                  aria-label={`Add ${dice}`}
                  disabled={!canChangeSelection || atLimit}
                  onClick={() => dispatch({ type: 'add', dice })}
                >
                  <span className="dice-glyph" aria-hidden="true">{dice.slice(1)}</span>
                  <span>{dice.toUpperCase()}</span>
                </button>
                <button
                  type="button"
                  className="dice-remove"
                  aria-label={`Remove ${dice}`}
                  disabled={!canChangeSelection || quantity === 0}
                  onClick={() => dispatch({ type: 'remove', dice })}
                >
                  −
                </button>
                <output className="dice-quantity" aria-label={`${dice} quantity`}>
                  {quantity}
                </output>
              </article>
            )
          })}
        </div>

        <div className="dice-results" aria-live="polite">
          {state.results.length > 0 ? (
            <>
              <div className="dice-results-list">
                {state.results.map((result, index) => (
                  <span className="dice-result" key={`${result.type}-${index}`}>
                    <b>{result.type.toUpperCase()}</b>
                    <strong>{result.value}</strong>
                  </span>
                ))}
              </div>
              <div className="dice-total">
                <span>Сумма</span>
                <strong>{calculateTotal(state.results)}</strong>
              </div>
            </>
          ) : (
            <span className="dice-state">{state.rollState}</span>
          )}
        </div>

        <div className="dice-controls">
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
              || selectedCount === 0
            }
          >
            {state.rollState === 'Rolling' ? 'Rolling…' : 'Roll Dice'}
          </button>
        </div>
      </section>
    </main>
  )
}
