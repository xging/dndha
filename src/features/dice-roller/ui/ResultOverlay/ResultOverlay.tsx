import { SkinWreath } from '../SkinArt'
import type { ArtSkinConfig } from '../skins'

export type ResultRevealPhase = 'hidden' | 'revealing' | 'visible' | 'hiding'

export type ResultOverlayProps = {
  total: number | null
  phase: ResultRevealPhase
  label: string
  art: ArtSkinConfig | null
}

export function ResultOverlay({ total, phase, label, art }: ResultOverlayProps) {
  if (total === null) return null

  return (
    <div
      className={`dice-result-reveal is-${phase}`}
      aria-hidden={phase !== 'visible'}
    >
      <div className="dice-result-content" aria-live="polite">
        {art && <SkinWreath skin={art} />}
        <span className="dice-result-label">{label}</span>
        <strong className="dice-result-total">{total}</strong>
      </div>
    </div>
  )
}
