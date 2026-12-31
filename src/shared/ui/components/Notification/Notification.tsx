import type { HTMLAttributes, ReactNode } from 'react'
import './Notification.css'

export type NotificationVariant = 'info' | 'success' | 'warning' | 'danger'
export type NotificationProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  variant?: NotificationVariant
  title?: string
  children: ReactNode
}

export const Notification = ({
  variant = 'info',
  title,
  className = '',
  children,
  ...props
}: NotificationProps) => (
  <div
    {...props}
    className={`ds-notification ds-notification--${variant}${className ? ` ${className}` : ''}`}
    role={variant === 'danger' ? 'alert' : 'status'}
    aria-live={variant === 'danger' ? 'assertive' : 'polite'}
  >
    {title && <strong className="ds-notification__title">{title}</strong>}
    <div>{children}</div>
  </div>
)
