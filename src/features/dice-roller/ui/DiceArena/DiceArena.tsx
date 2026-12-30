import { useRef, type PointerEvent, type ReactNode, type RefObject } from 'react'
import type { DiceThrowVector } from '../../engine/diceEngineTypes'
import type { TableField } from '../diceSkins'

const MIN_SWIPE_PX = 45

export type DiceArenaProps = {
  arenaRef: RefObject<HTMLDivElement | null>
  field: TableField
  errorMessage: string | null
  onSwipeRoll?: (throwVector: DiceThrowVector) => void
  children?: ReactNode
}

export const DiceArena = ({ arenaRef, field, errorMessage, onSwipeRoll, children }: DiceArenaProps) => {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null)

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!onSwipeRoll) return
    swipeStartRef.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current
    swipeStartRef.current = null
    if (!start || !onSwipeRoll) return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    const dist = Math.hypot(dx, dy)
    if (dist < MIN_SWIPE_PX) return

    const scale = Math.min(1, dist / 220)
    onSwipeRoll({ x: (dx / dist) * scale, z: (dy / dist) * scale })
  }

  return (
    <section className="dice-arena-section" aria-label="Dice arena">
      <div
        id="dice-arena"
        ref={arenaRef}
        className={`dice-arena dice-arena-field-${field}`}
        aria-label="3D dice visualization"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { swipeStartRef.current = null }}
      />
      {children}
      {errorMessage && (
        <p className="dice-error" role="alert">{errorMessage}</p>
      )}
    </section>
  )
}
