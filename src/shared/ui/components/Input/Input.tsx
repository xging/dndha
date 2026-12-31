import { useId, type InputHTMLAttributes } from 'react'
import './Input.css'

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: string
  error?: string
}

export const Input = ({ id, label, error, className = '', ...props }: InputProps) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const describedBy = [props['aria-describedby'], error ? errorId : undefined]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="ds-field">
      {label && <label className="ds-field__label" htmlFor={inputId}>{label}</label>}
      <input
        {...props}
        id={inputId}
        className={`ds-input${error ? ' ds-input--error' : ''}${className ? ` ${className}` : ''}`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy || undefined}
      />
      {error && <span id={errorId} className="ds-field__error">{error}</span>}
    </div>
  )
}
