import type { ReactNode } from 'react'

type CampaignFieldProps = {
  label: string
  inputId?: string
  wide?: boolean
  children: ReactNode
}

export const CampaignField = ({ label, inputId, wide = false, children }: CampaignFieldProps) => {
  return (
    <label
      className={`campaign-panel-field${wide ? ' is-wide' : ''}`}
      htmlFor={inputId}
    >
      <span className="campaign-panel-label">{label}</span>
      {children}
    </label>
  )
}
