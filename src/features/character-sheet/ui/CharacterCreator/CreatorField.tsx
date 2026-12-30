import type { ReactNode } from 'react'

type CreatorFieldProps = {
  label: string
  children: ReactNode
}

export const CreatorField = ({ label, children }: CreatorFieldProps) => {
  return (
    <label className="creator-field">
      <span className="creator-label">{label}</span>
      {children}
    </label>
  )
}
