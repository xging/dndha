import type { ReactNode } from 'react'
import type { DiceType } from '../../domain/dice'

const DICE_SHAPES: Record<DiceType, ReactNode> = {
  d4: (
    <>
      <polygon points="16,3 29,27 3,27" />
      <path d="M16 3 V18 M3 27 L16 18 L29 27" />
    </>
  ),
  d6: (
    <>
      <polygon points="16,3 28,9.5 28,22.5 16,29 4,22.5 4,9.5" />
      <path d="M4 9.5 L16 16 L28 9.5 M16 16 V29" />
    </>
  ),
  d8: (
    <>
      <polygon points="16,2 29,16 16,30 3,16" />
      <path d="M3 16 H29 M16 2 V30" />
    </>
  ),
  d10: (
    <>
      <polygon points="16,2 28,12 22,30 10,30 4,12" />
      <path d="M4 12 L16 18 L28 12 M16 18 L10 30 M16 18 L22 30" />
    </>
  ),
  d12: (
    <>
      <polygon points="16,3 29.3,12.7 24.2,28.3 7.8,28.3 2.7,12.7" />
      <polygon points="16,11 21.7,15.2 19.5,21.9 12.5,21.9 10.3,15.2" />
      <path d="M16 3 V11 M29.3 12.7 L21.7 15.2 M24.2 28.3 L19.5 21.9 M7.8 28.3 L12.5 21.9 M2.7 12.7 L10.3 15.2" />
    </>
  ),
  d20: (
    <>
      <polygon points="16,2 28,9 28,23 16,30 4,23 4,9" />
      <polygon points="16,10 23,22 9,22" />
      <path d="M16 2 V10 M28 9 L23 22 M4 9 L9 22 M16 30 L23 22 M16 30 L9 22" />
    </>
  ),
  d100: (
    <>
      <circle cx="16" cy="16" r="13" />
      <circle cx="16" cy="16" r="9" />
      <text x="16" y="19.5" textAnchor="middle">%</text>
    </>
  ),
}

export type DiceIconProps = {
  type: DiceType
  className?: string
}

export const DiceIcon = ({ type, className }: DiceIconProps) => {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {DICE_SHAPES[type]}
    </svg>
  )
}
