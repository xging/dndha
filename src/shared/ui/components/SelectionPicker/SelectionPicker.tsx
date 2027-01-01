import { useId, useState, type ReactNode } from 'react'
import { Modal } from '../Modal/Modal'
import './SelectionPicker.css'

export type SelectionPickerOption = {
  id: string
  label: string
  description?: string
  icon?: ReactNode
}

export type SelectionPickerProps = {
  label: string
  value: string
  displayValue?: string
  options: readonly SelectionPickerOption[]
  onChange: (value: string) => void
}

export const SelectionPicker = ({ label, value, displayValue, options, onChange }: SelectionPickerProps) => {
  const [open, setOpen] = useState(false)
  const descriptionId = useId()
  const selected = options.find((option) => option.id === value)

  return (
    <div className="ds-selection-picker">
      <button type="button" className="ds-selection-picker__trigger" aria-label={`${label}: ${displayValue ?? selected?.label ?? value}`}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {selected?.icon && <span className="ds-selection-picker__icon" aria-hidden="true">{selected.icon}</span>}
        <span className="ds-selection-picker__text">
          <span className="ds-selection-picker__label">{label}</span>
          <strong>{displayValue ?? selected?.label ?? value}</strong>
        </span>
        <span className="ds-selection-picker__change">Change</span>
      </button>
      <Modal open={open} onOpenChange={setOpen} title={`Choose ${label}`}>
        <div className="ds-selection-picker__options">
          {options.map((option, index) => (
            <button type="button" key={option.id} className="ds-selection-picker__option"
              aria-label={option.label} aria-pressed={option.id === value}
              aria-describedby={option.description ? `${descriptionId}-${index}` : undefined}
              onClick={() => {
                onChange(option.id)
                setOpen(false)
              }}>
              {option.icon && <span className="ds-selection-picker__icon" aria-hidden="true">{option.icon}</span>}
              <span className="ds-selection-picker__text">
                <strong>{option.label}</strong>
                {option.description && <span id={`${descriptionId}-${index}`} className="ds-selection-picker__description">{option.description}</span>}
              </span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
