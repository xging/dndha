import type { HTMLAttributes } from 'react'
import './Card.css'

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: 'default' | 'outlined'
}

export const Card = ({ variant = 'default', className = '', ...props }: CardProps) => (
  <div
    {...props}
    className={`ds-card ds-card--${variant}${className ? ` ${className}` : ''}`}
  />
)
