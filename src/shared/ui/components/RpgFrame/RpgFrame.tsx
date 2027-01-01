import type { HTMLAttributes } from 'react'
import './RpgFrame.css'

export type RpgFrameProps = HTMLAttributes<HTMLDivElement> & {
  variant?: 'card' | 'navigation'
}

export const RpgFrame = ({ variant = 'card', className = '', ...props }: RpgFrameProps) => (
  <div {...props} className={`ds-rpg-frame ds-rpg-frame--${variant}${className ? ` ${className}` : ''}`} />
)
