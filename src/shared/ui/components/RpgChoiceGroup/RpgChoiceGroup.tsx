import type { ReactNode } from 'react'
import { Button } from '../Button/Button'
import { Tooltip } from '../Tooltip/Tooltip'
import './RpgChoiceGroup.css'

export type RpgChoice = {
  id: string
  label: string
  icon?: ReactNode
  disabled?: boolean
  disabledReason?: string
}

export type RpgChoiceGroupProps = {
  label: string
  items: RpgChoice[]
  selected: string
  variant?: 'filters' | 'navigation'
  onSelect?: (id: string) => void
}

export const RpgChoiceGroup = ({ label, items, selected, variant = 'filters', onSelect }: RpgChoiceGroupProps) => (
  <nav className={`ds-rpg-choice-group ds-rpg-choice-group--${variant}`} aria-label={label}>
    {items.map((item) => {
      const active = selected === item.id
      const button = (
        <Button
          variant={active ? 'primary' : 'secondary'}
          className={`ds-rpg-choice${active ? ' is-selected' : ''}`}
          aria-disabled={item.disabled || undefined}
          aria-label={item.disabled && item.disabledReason ? `${item.label}. ${item.disabledReason}` : undefined}
          title={item.disabled ? item.disabledReason : undefined}
          aria-pressed={variant === 'filters' ? active : undefined}
          aria-current={variant === 'navigation' && active ? 'page' : undefined}
          onClick={(event) => {
            if (item.disabled) event.currentTarget.focus()
            else onSelect?.(item.id)
          }}
        >
          {item.icon && <span className="ds-rpg-choice__icon" aria-hidden="true">{item.icon}</span>}
          <span>{item.label}</span>
        </Button>
      )
      return item.disabled && item.disabledReason
        ? <Tooltip key={item.id} content={item.disabledReason}>{button}</Tooltip>
        : <span className="ds-rpg-choice-group__item" key={item.id}>{button}</span>
    })}
  </nav>
)
