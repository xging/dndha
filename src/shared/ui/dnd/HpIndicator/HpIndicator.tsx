import type { CSSProperties } from 'react'
import './HpIndicator.css'

export type HpIndicatorProps = {
  current: number
  max: number
  label?: string
}

export const HpIndicator = ({ current, max, label = 'Хиты' }: HpIndicatorProps) => {
  const safeMax = Math.max(1, max)
  const safeCurrent = Math.min(safeMax, Math.max(0, current))
  const percentage = (safeCurrent / safeMax) * 100
  const progressStyle = { '--ds-hp-progress': `${percentage}%` } as CSSProperties

  return (
    <div
      className={`ds-hp-indicator${percentage <= 25 ? ' ds-hp-indicator--low' : ''}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeCurrent}
      style={progressStyle}
    >
      <div className="ds-hp-indicator__label">
        <span>{label}</span>
        <strong>{safeCurrent} / {safeMax}</strong>
      </div>
      <div className="ds-hp-indicator__track" aria-hidden="true">
        <div className="ds-hp-indicator__fill" />
      </div>
    </div>
  )
}
