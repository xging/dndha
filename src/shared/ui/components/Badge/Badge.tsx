import type { HTMLAttributes } from 'react'
import './Badge.css'

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant
}

export const Badge = ({ variant = 'neutral', className = '', ...props }: BadgeProps) => (
  <span
    {...props}
    className={`ds-badge ds-badge--${variant}${className ? ` ${className}` : ''}`}
  />
)
