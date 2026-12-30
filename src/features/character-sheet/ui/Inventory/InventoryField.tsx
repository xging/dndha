import type { ReactNode } from 'react'

type InventoryFieldProps = {
  label: string
  wide?: boolean
  children: ReactNode
}

export const InventoryField = ({ label, wide = false, children }: InventoryFieldProps) => {
  return (
    <label className={`inv-field${wide ? ' is-wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}
