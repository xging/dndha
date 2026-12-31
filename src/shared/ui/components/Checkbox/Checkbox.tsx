import type { InputHTMLAttributes } from 'react'
import './Checkbox.css'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  label: string
}

export const Checkbox = ({ label, className = '', ...props }: CheckboxProps) => (
  <label className={`ds-checkbox${className ? ` ${className}` : ''}`}>
    <input {...props} type="checkbox" className="ds-checkbox__input" />
    <span className="ds-checkbox__mark" aria-hidden="true" />
    <span>{label}</span>
  </label>
)
