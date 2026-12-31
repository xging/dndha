import type { ReactNode } from 'react'
import { Button, type ButtonProps } from '../Button/Button'
import './IconButton.css'

export type IconButtonProps = Omit<ButtonProps, 'children'> & {
  icon: ReactNode
  'aria-label': string
}

export const IconButton = ({ icon, width, height, ...props }: IconButtonProps) => (
  <Button
    {...props}
    width={width}
    height={height}
    className={`ds-icon-button${width !== undefined || height !== undefined ? ' ds-icon-button--custom' : ''}${props.className ? ` ${props.className}` : ''}`}
  >
    {icon}
  </Button>
)
