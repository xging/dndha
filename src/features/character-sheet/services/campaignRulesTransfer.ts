import {
  campaignPackFileName,
  serializeCampaignPack,
  TEMPLATE_CAMPAIGN_PACK,
  type CampaignRulesPack,
} from '../domain/campaignRules'

export const downloadTextFile = (filename: string, text: string): void => {
  if (typeof document === 'undefined') return
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
  const objectUrl =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(blob)
      : null
  const link = document.createElement('a')
  link.href = objectUrl ?? `data:application/json;charset=utf-8,${encodeURIComponent(text)}`
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  if (objectUrl) URL.revokeObjectURL(objectUrl)
}

export const downloadCampaignPack = (pack: CampaignRulesPack): void => {
  downloadTextFile(campaignPackFileName(pack), serializeCampaignPack(pack))
}

export const downloadCampaignTemplate = (): void => {
  downloadTextFile(campaignPackFileName(TEMPLATE_CAMPAIGN_PACK), serializeCampaignPack(TEMPLATE_CAMPAIGN_PACK))
}
