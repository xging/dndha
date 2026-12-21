export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  values?: number[]
  phase: ResultRevealPhase
  label: string
  onDismiss?: () => void
}

export function ResultOverlay({ total, values, phase, label, onDismiss }: ResultOverlayProps) {
  if (total === null) return null

  const breakdown = values && values.length > 1 ? values.join(' + ') : null

  return (
    <div
      className={`dice-result-reveal is-${phase}`}
      aria-hidden={phase !== 'visible'}
      onClick={phase === 'visible' ? onDismiss : undefined}
    >
      <div className="dice-result-content" aria-live="polite">
        <span className="dice-result-label">{label}</span>
        <div className="dice-result-total-row">
          <span className="dice-result-flourish" aria-hidden="true" />
          <strong className="dice-result-total">{total}</strong>
          <span className="dice-result-flourish" aria-hidden="true" />
        </div>
        {breakdown && <span className="dice-result-breakdown">{breakdown}</span>}
      </div>
    </div>
  )
}
