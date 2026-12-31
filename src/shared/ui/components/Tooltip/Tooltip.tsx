import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'
import './Tooltip.css'

export type TooltipProps = {
  content: ReactNode
  children: ReactElement<{ 'aria-describedby'?: string }>
}

export const Tooltip = ({ content, children }: TooltipProps) => {
  const tooltipId = useId()
  const describedBy = [children.props['aria-describedby'], tooltipId].filter(Boolean).join(' ')

  return (
    <span className="ds-tooltip">
      {cloneElement(children, { 'aria-describedby': describedBy })}
      <span id={tooltipId} className="ds-tooltip__content" role="tooltip">{content}</span>
    </span>
  )
}
