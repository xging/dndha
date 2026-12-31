import type { ReactNode } from 'react'
import { Button, type ButtonProps } from '../Button/Button'
import './IconButton.css'

export type IconButtonProps = Omit<ButtonProps, 'children'> & {
  icon: ReactNode
  'aria-label': string
}

export const IconButton = ({ icon, ...props }: IconButtonProps) => (
  <Button {...props} className={`ds-icon-button${props.className ? ` ${props.className}` : ''}`}>
    {icon}
  </Button>
)
