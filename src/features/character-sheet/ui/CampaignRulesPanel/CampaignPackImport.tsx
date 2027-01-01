import { useState, type ChangeEvent } from 'react'
import {
  diffCampaignPack,
  parseCampaignPackJson,
  type CampaignPackValidationError,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import { CampaignField } from './CampaignField'

type CampaignPackImportProps = {
  onImport: (pack: CampaignRulesPack) => boolean | void
  onNotice: (notice: string) => void
  onClose: () => void
}

export const CampaignPackImport = ({
  onImport,
  onNotice,
  onClose,
}: CampaignPackImportProps) => {
  const [text, setText] = useState('')
  const [result, setResult] = useState<{
    pack: CampaignRulesPack | null
    errors: CampaignPackValidationError[]
  } | null>(null)

  const check = (value: string) => {
    const parsed = parseCampaignPackJson(value)
    setResult({ pack: parsed.pack, errors: parsed.errors })
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const fileText = await file.text()
    setText(fileText)
    check(fileText)
  }

  const apply = () => {
    if (!result?.pack) return
    if (onImport(result.pack) === false) return
    onNotice(`Imported “${result.pack.name}”.`)
    onClose()
  }

  const previewDiff = result?.pack ? diffCampaignPack(result.pack) : []

  return (
    <div className="campaign-panel-import">
      <CampaignField label="Campaign rules JSON" inputId="campaign-pack-json">
        <textarea
          id="campaign-pack-json"
          className="campaign-panel-textarea"
          value={text}
          placeholder='{"formatVersion":1,"id":"my-campaign","name":"My Campaign","version":1,"base":"dnd-5e-2024"}'
          rows={8}
          onChange={(event) => setText(event.target.value)}
        />
      </CampaignField>

      <div className="campaign-panel-actions">
        <label className="campaign-panel-btn">
          Choose file
          <input type="file" accept=".json,application/json" hidden onChange={(event) => void handleFileChange(event)} />
        </label>
        <button type="button" className="campaign-panel-btn" onClick={() => check(text)}>
          Check JSON
        </button>
        {result?.pack && (
          <button type="button" className="campaign-panel-btn is-primary" onClick={apply}>
            Apply import
          </button>
        )}
      </div>

      {result && result.errors.length > 0 && (
        <div className="campaign-panel-errors" role="alert">
          {result.errors.map((error) => (
            <p key={`${error.path}-${error.message}`}>
              {error.path}: {error.message}
            </p>
          ))}
        </div>
      )}

      {result?.pack && (
        <div className="campaign-panel-preview">
          <h3>
            Preview: {result.pack.name} (v{result.pack.version})
          </h3>
          <ul>{previewDiff.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}
    </div>
  )
}
