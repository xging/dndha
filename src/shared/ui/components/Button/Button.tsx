import type { ButtonHTMLAttributes } from 'react'
import './Button.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
}

export const Button = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) => (
  <button
    {...props}
    type={type}
    className={`ds-button ds-button--${variant} ds-button--${size}${fullWidth ? ' ds-button--full' : ''}${className ? ` ${className}` : ''}`}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
  >
    {loading && <span className="ds-button__spinner" aria-hidden="true" />}
    {children}
  </button>
)
