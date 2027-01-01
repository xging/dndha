import type { HTMLAttributes } from 'react'
import './RpgPageBackdrop.css'

export type RpgPageBackdropProps = HTMLAttributes<HTMLDivElement>

export const RpgPageBackdrop = ({ className = '', ...props }: RpgPageBackdropProps) => (
  <div {...props} className={`ds-rpg ds-rpg-page${className ? ` ${className}` : ''}`} />
)
