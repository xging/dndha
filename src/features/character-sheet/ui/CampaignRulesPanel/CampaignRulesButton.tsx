import { useState } from 'react'
import { BASE_CAMPAIGN_PACK } from '../../domain/campaignRules'
import { useI18n } from '../../i18n/useI18n'
import { CampaignRulesPanel, type CampaignRulesPanelProps } from './CampaignRulesPanel'

export type CampaignRulesButtonProps = Omit<CampaignRulesPanelProps, 'onClose'>

export const CampaignRulesButton = (props: CampaignRulesButtonProps) => {
  const [open, setOpen] = useState(false)
  const { m } = useI18n()
  const activePack = props.packs.find((pack) => pack.id === props.activePackId)
  const isCustomised = activePack !== undefined && activePack !== BASE_CAMPAIGN_PACK
  const label = isCustomised ? `${m.campaignRules}: ${activePack.name}` : m.campaignRules

  return (
    <>
      <button
        type="button"
        className={`campaign-rules-button${isCustomised ? ' is-customised' : ''}`}
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
      </button>
      {open && <CampaignRulesPanel {...props} onClose={() => setOpen(false)} />}
    </>
  )
}
