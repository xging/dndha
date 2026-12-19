import { ResultWreath } from '../FantasyDecor'

export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  phase: ResultRevealPhase
  label: string
  isFantasy: boolean
}

export function ResultOverlay({ total, phase, label, isFantasy }: ResultOverlayProps) {
  if (total === null) return null

  return (
    <div
      className={`dice-result-reveal is-${phase}`}
      aria-hidden={phase !== 'visible'}
    >
      <div className="dice-result-content" aria-live="polite">
        {isFantasy && <ResultWreath />}
        <span className="dice-result-label">{label}</span>
        <strong className="dice-result-total">{total}</strong>
      </div>
    </div>
  )
}
