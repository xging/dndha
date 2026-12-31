import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './Button.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
  isAnimated?: boolean
  decorator?: ReactNode
  decoratorPosition?: 'before' | 'after'
  width?: number
  height?: number
}

export const Button = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  isAnimated = false,
  decorator,
  decoratorPosition = 'before',
  width,
  height,
  disabled,
  type = 'button',
  className = '',
  style,
  children,
  ...props
}: ButtonProps) => (
  <button
    {...props}
    type={type}
    className={`ds-button ds-button--${variant} ds-button--${size}${fullWidth ? ' ds-button--full' : ''}${isAnimated ? ' ds-button--animated' : ''}${className ? ` ${className}` : ''}`}
    style={{
      ...style,
      ...(width !== undefined && { width: fullWidth ? '100%' : 'max-content', minWidth: width }),
      ...(height !== undefined && { height: 'auto', minHeight: height }),
    }}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
  >
    {loading && <span className="ds-button__spinner" aria-hidden="true" />}
    {decorator != null && decoratorPosition === 'before' && (
      <span className="ds-button__decorator" aria-hidden="true">{decorator}</span>
    )}
    {children}
    {decorator != null && decoratorPosition === 'after' && (
      <span className="ds-button__decorator" aria-hidden="true">{decorator}</span>
    )}
  </button>
)
