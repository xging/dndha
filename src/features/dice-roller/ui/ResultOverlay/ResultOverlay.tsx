import type { RollGrade } from '../../domain/rollGrade'

export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  values?: number[]
  phase: ResultRevealPhase
  label: string
  dismissLabel: string
  grade?: RollGrade | null
  // Replaces the default label when the grade is worth naming.
  gradeLabel?: string | null
  onDismiss?: () => void
}

export const ResultOverlay = ({
  total,
  values,
  phase,
  label,
  dismissLabel,
  grade,
  gradeLabel,
  onDismiss,
}: ResultOverlayProps) => {
  if (total === null) return null

  const breakdown = values && values.length > 1 ? values.join(' + ') : null

  return (
    <button
      type="button"
      className={`dice-result-reveal is-${phase}${grade ? ` is-grade-${grade}` : ''}`}
      aria-hidden={phase !== 'visible'}
      aria-label={`${dismissLabel}, total ${total}${gradeLabel ? `, ${gradeLabel}` : ''}`}
      tabIndex={phase === 'visible' ? 0 : -1}
      onClick={phase === 'visible' ? onDismiss : undefined}
    >
      <span className="dice-result-content" aria-live="polite">
        <span className="dice-result-label">{gradeLabel ?? label}</span>
        <span className="dice-result-total-row">
          <span className="dice-result-flourish" aria-hidden="true" />
          <strong className="dice-result-total">{total}</strong>
          <span className="dice-result-flourish" aria-hidden="true" />
        </span>
        {breakdown && <span className="dice-result-breakdown">{breakdown}</span>}
      </span>
    </button>
  )
}
