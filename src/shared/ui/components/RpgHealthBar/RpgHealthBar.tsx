import type { CSSProperties } from 'react'
import { Icon } from '../Icon/Icon'
import './RpgHealthBar.css'

export type RpgHealthBarProps = {
  current: number | null
  max: number | null
  label: string
  labelVariant?: 'text' | 'heart'
  compact?: boolean
  temporary?: number
  temporaryLabel?: string
}

export const RpgHealthBar = ({ current, max, label, labelVariant = 'text', compact = false, temporary = 0, temporaryLabel }: RpgHealthBarProps) => {
  const configured = current !== null && max !== null
  const safeMax = configured ? Math.max(0, max) : 0
  const safeCurrent = configured ? Math.max(0, Math.min(current, safeMax)) : 0
  const percentage = safeMax > 0 ? safeCurrent / safeMax * 100 : 0
  const progressStyle = { '--rpg-health-progress': `${percentage}%` } as CSSProperties

  return (
    <span className={`ds-rpg-health${compact ? ' ds-rpg-health--compact' : ''}`}>
      <span className="ds-rpg-health__label">
        {labelVariant === 'heart' ? (
          <>
            <Icon name="heart" size="sm" className="ds-rpg-health__heart" />
            <span className="ds-rpg-health__visually-hidden">{label}</span>
          </>
        ) : <span>{label}</span>}
        <span className="ds-rpg-health__value">{configured ? `${current} / ${max}` : '—'}</span>
        {temporary > 0 && temporaryLabel && (compact ? (
          <span className="ds-rpg-health__temporary" title={`${temporaryLabel}: +${temporary}`}>
            <span aria-hidden="true">+{temporary}</span>
            <span className="ds-rpg-health__visually-hidden">{temporaryLabel}: +{temporary}</span>
          </span>
        ) : <span>{temporaryLabel}: +{temporary}</span>)}
      </span>
      {configured && safeMax > 0 ? (
        <span
          className="ds-rpg-health__track"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={safeMax}
          aria-valuenow={safeCurrent}
        >
          <span className="ds-rpg-health__fill" style={progressStyle} />
        </span>
      ) : <span className="ds-rpg-health__track" aria-hidden="true" />}
    </span>
  )
}
