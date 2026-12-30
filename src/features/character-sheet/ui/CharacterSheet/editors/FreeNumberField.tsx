import { useId, useState } from 'react'
import { parseFreeInteger } from '../../../domain/freeCharacter'

type Props = {
  label: string
  value: number | null
  optional?: boolean
  min?: number
  max?: number
  onCommit: (value: number | null) => void
}

export const FreeNumberField = ({ label, value, optional, min, max, onCommit }: Props) => {
  const fieldId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)

  const commit = (input: HTMLInputElement) => {
    if (draft === null) return
    const parsed = parseFreeInteger(draft)
    const valid = parsed === null
      ? optional && draft.trim() === ''
      : (min === undefined || parsed >= min) && (max === undefined || parsed <= max)
    input.setCustomValidity(valid && !input.validity.badInput ? '' : 'Enter a valid whole number.')
    if (input.validity.valid) {
      onCommit(parsed)
      setDraft(null)
      setInvalid(false)
    } else {
      setInvalid(true)
    }
  }

  return (
    <div className="free-field">
      <label htmlFor={fieldId}>{label}</label>
      <input
        id={fieldId} type="number" step={1} min={min} max={max} value={draft ?? value ?? ''}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${fieldId}-error` : undefined}
        onChange={(event) => {
          event.target.setCustomValidity('')
          setDraft(event.target.value)
          setInvalid(false)
        }}
        onBlur={(event) => commit(event.currentTarget)}
        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}
      />
      {invalid && <small id={`${fieldId}-error`} role="alert">Enter a whole number{min !== undefined ? ` of at least ${min}` : ''}{max !== undefined ? ` up to ${max}` : ''}.</small>}
    </div>
  )
}
