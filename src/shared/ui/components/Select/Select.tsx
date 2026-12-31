import { useId, type SelectHTMLAttributes } from 'react'
import './Select.css'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
}

export const Select = ({ id, label, error, className = '', children, ...props }: SelectProps) => {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`
  const describedBy = [props['aria-describedby'], error ? errorId : undefined]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="ds-field">
      {label && <label className="ds-field__label" htmlFor={selectId}>{label}</label>}
      <select
        {...props}
        id={selectId}
        className={`ds-select${error ? ' ds-select--error' : ''}${className ? ` ${className}` : ''}`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy || undefined}
      >
        {children}
      </select>
      {error && <span id={errorId} className="ds-field__error">{error}</span>}
    </div>
  )
}
