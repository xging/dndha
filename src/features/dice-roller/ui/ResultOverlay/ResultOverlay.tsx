export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  phase: ResultRevealPhase
  label: string
}

export function ResultOverlay({ total, phase, label }: ResultOverlayProps) {
  if (total === null) return null

  return (
    <div
      className={`dice-result-reveal is-${phase}`}
      aria-hidden={phase !== 'visible'}
    >
      <div className="dice-result-content" aria-live="polite">
        <span className="dice-result-label">{label}</span>
        <strong className="dice-result-total">{total}</strong>
      </div>
    </div>
  )
}
