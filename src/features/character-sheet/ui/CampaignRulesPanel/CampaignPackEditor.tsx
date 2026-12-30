import { useMemo, useState } from 'react'
import {
  diffCampaignPack,
  slugifyCampaignPackId,
  validateCampaignPack,
  type CampaignPackValidationError,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import {
  buildCampaignPackFromDraft,
  type CampaignPackDraft,
} from './campaignPackEditorModel'
import { CampaignPackBasicsSection } from './CampaignPackBasicsSection'
import { CampaignPackContentSection } from './CampaignPackContentSection'

export type CampaignPackEditorProps = {
  initialDraft: CampaignPackDraft
  heading: string
  onSave: (pack: CampaignRulesPack) => void
  onCancel: () => void
}

export const CampaignPackEditor = ({
  initialDraft,
  heading,
  onSave,
  onCancel,
}: CampaignPackEditorProps) => {
  const [draft, setDraft] = useState(initialDraft)
  const [idEdited, setIdEdited] = useState(false)
  const [errors, setErrors] = useState<CampaignPackValidationError[]>([])

  const builtPack = useMemo(() => buildCampaignPackFromDraft(draft), [draft])
  const validation = useMemo(() => validateCampaignPack(builtPack), [builtPack])

  const patch = (next: Partial<CampaignPackDraft>) => setDraft((prev) => ({ ...prev, ...next }))

  const handleNameChange = (name: string) => {
    setDraft((prev) => ({
      ...prev,
      name,
      id: idEdited ? prev.id : name.trim() ? slugifyCampaignPackId(name) : '',
    }))
  }

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    const result = validateCampaignPack(buildCampaignPackFromDraft(draft))
    if (!result.pack) {
      setErrors(result.errors)
      return
    }
    setErrors([])
    onSave(result.pack)
  }

  return (
    <form className="campaign-editor" onSubmit={handleSave} aria-label={heading}>
      <h3 className="campaign-editor-title">{heading}</h3>

      <CampaignPackBasicsSection draft={draft} onPatch={patch} onNameChange={handleNameChange}
        onEditId={(id) => { setIdEdited(true); patch({ id }) }} />
      <CampaignPackContentSection draft={draft} onPatch={patch} />

      {errors.length > 0 && (
        <div className="campaign-panel-errors" role="alert">
          {errors.map((error) => (
            <p key={`${error.path}-${error.message}`}>
              {error.path}: {error.message}
            </p>
          ))}
        </div>
      )}

      {validation.pack && (
        <div className="campaign-panel-preview">
          <h3>Preview: {validation.pack.name} (v{validation.pack.version})</h3>
          <ul>
            {diffCampaignPack(validation.pack).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="campaign-panel-actions">
        <button type="submit" className="campaign-panel-btn is-primary">
          Save pack
        </button>
        <button type="button" className="campaign-panel-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
