import type { AnchorHTMLAttributes, ReactNode } from 'react'
import './NavigationLink.css'

export type NavigationLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  current?: boolean
  children: ReactNode
}

export const NavigationLink = ({
  current = false,
  className = '',
  children,
  ...props
}: NavigationLinkProps) => (
  <a
    {...props}
    className={`ds-navigation-link${current ? ' ds-navigation-link--current' : ''}${className ? ` ${className}` : ''}`}
    aria-current={current ? 'page' : undefined}
  >
    {children}
  </a>
)
