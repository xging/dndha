import type { ReactNode } from 'react'

type FreeFieldProps = {
  label: ReactNode
  className?: string
  children: ReactNode
}

export const FreeField = ({ label, className = '', children }: FreeFieldProps) => {
  return (
    <label className={`free-field${className ? ` ${className}` : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}
