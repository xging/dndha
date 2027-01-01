import type { SVGProps } from 'react'
import './Icon.css'

export type IconName = 'check' | 'chevronDown' | 'close' | 'plus' | 'search'
  | 'home' | 'characters' | 'dice' | 'book' | 'people' | 'star'
  | 'edit' | 'duplicate' | 'delete' | 'open' | 'heart' | 'settings'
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
  home: 'm2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9',
  characters: 'M12 2 3 6v8q2 5 9 8 7-3 9-8V6ZM12 3v18M5 9h14',
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM7 7h.1M17 7h.1M12 12h.1M7 17h.1M17 17h.1',
  book: 'M12 5v16M3 4q5-2 9 2 4-4 9-2v15q-5-2-9 2-4-4-9-2Z',
  people: 'M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 21v-4a6 6 0 0 1 12 0v4M5 5a3 3 0 0 0 0 6M19 5a3 3 0 0 1 0 6M2 20v-4q0-3 3-3M22 20v-4q0-3-3-3',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  edit: 'm4 16 13-13 4 4L8 20l-5 1ZM14 6l4 4',
  duplicate: 'M5 3h9a2 2 0 0 1 2 2v3M5 17a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M11 8h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
  delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  open: 'm9 4 8 8-8 8',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  settings: 'M10 2h4l.5 2.3 1.8.8 2-1.3 2.8 2.8-1.3 2 .8 1.8 2.3.5v4l-2.3.5-.8 1.8 1.3 2-2.8 2.8-2-1.3-1.8.8-.5 2.3h-4l-.5-2.3-1.8-.8-2 1.3-2.8-2.8 1.3-2-.8-1.8-2.3-.5v-4l2.3-.5.8-1.8-1.3-2 2.8-2.8 2 1.3 1.8-.8ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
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
