import type { SVGProps } from 'react'
import './Icon.css'

export type IconName = 'check' | 'chevronDown' | 'close' | 'plus' | 'search'
export type IconSize = 'sm' | 'md' | 'lg'

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'name' | 'size'> & {
  name: IconName
  size?: IconSize
  label?: string
}

const ICON_PATHS: Record<IconName, string> = {
  check: 'm5 12 4 4L19 6',
  chevronDown: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  search: 'm20 20-4.3-4.3M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
}

export const Icon = ({ name, size = 'md', label, className = '', ...props }: IconProps) => (
  <svg
    {...props}
    className={`ds-icon ds-icon--${size}${className ? ` ${className}` : ''}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
)
