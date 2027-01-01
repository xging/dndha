import { useId } from 'react'
import './NumberStepper.css'

export type NumberStepperProps = {
  label: string
  value: string
  min: number
  max?: number
  fallback: number
  onChange: (value: string) => void
}

export const NumberStepper = ({ label, value, min, max, fallback, onChange }: NumberStepperProps) => {
  const id = useId()
  const number = value === '' ? fallback : Number(value)
  const step = (amount: number) => {
    const base = Number.isSafeInteger(number) ? number : fallback
    onChange(String(Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, base + amount))))
  }
  return (
    <div className="ds-number-stepper">
      <label htmlFor={id}>{label}</label>
      <div className="ds-number-stepper__controls">
        <button type="button" aria-label={`Decrease ${label}`} disabled={number <= min} onClick={() => step(-1)}>−</button>
        <input id={id} type="number" step={1} min={min} max={max} value={value}
          placeholder={String(fallback)} onChange={(event) => onChange(event.target.value)} />
        <button type="button" aria-label={`Increase ${label}`} disabled={max !== undefined && number >= max} onClick={() => step(1)}>+</button>
      </div>
    </div>
  )
}
