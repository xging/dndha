export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  values?: number[]
  phase: ResultRevealPhase
  label: string
  dismissLabel: string
  onDismiss?: () => void
}

export function ResultOverlay({
  total,
  values,
  phase,
  label,
  dismissLabel,
  onDismiss,
}: ResultOverlayProps) {
  if (total === null) return null

  const breakdown = values && values.length > 1 ? values.join(' + ') : null

  return (
    <button
      type="button"
      className={`dice-result-reveal is-${phase}`}
      aria-hidden={phase !== 'visible'}
      aria-label={`${dismissLabel}, total ${total}`}
      tabIndex={phase === 'visible' ? 0 : -1}
      onClick={phase === 'visible' ? onDismiss : undefined}
    >
      <span className="dice-result-content" aria-live="polite">
        <span className="dice-result-label">{label}</span>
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
