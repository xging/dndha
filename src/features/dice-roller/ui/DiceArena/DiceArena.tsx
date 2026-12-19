import type { ReactNode, RefObject } from 'react'
import type { TableField } from '../diceSkins'

export type DiceArenaProps = {
  arenaRef: RefObject<HTMLDivElement | null>
  field: TableField
  errorMessage: string | null
  children?: ReactNode
}

export function DiceArena({ arenaRef, field, errorMessage, children }: DiceArenaProps) {
  return (
    <section className="dice-arena-section" aria-label="Dice arena">
      <div
        id="dice-arena"
        ref={arenaRef}
        className={`dice-arena dice-arena-field-${field}`}
        aria-label="3D dice visualization"
      />
      {children}
      {errorMessage && (
        <p className="dice-error" role="alert">{errorMessage}</p>
      )}
    </section>
  )
}
