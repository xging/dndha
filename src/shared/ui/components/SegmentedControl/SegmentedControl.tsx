import { useId } from 'react'
import './SegmentedControl.css'

export type SegmentedControlProps = {
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  onChange: (value: string) => void
}

export const SegmentedControl = ({ label, value, options, onChange }: SegmentedControlProps) => {
  const name = useId()
  return (
    <fieldset className="ds-segmented">
      <legend className="ds-segmented__label">{label}</legend>
      <div className="ds-segmented__options">
        {options.map((option) => (
          <label className="ds-segmented__option" key={option.value}>
            <input type="radio" name={name} value={option.value} checked={value === option.value}
              onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
