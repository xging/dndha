import type { CampaignAbilityMethod } from '../../domain/campaignRules'
import type { CampaignPackDraft } from './campaignPackEditorModel'
import { CampaignField } from './CampaignField'

const ABILITY_METHOD_OPTIONS: readonly { id: CampaignAbilityMethod; label: string }[] = [
  { id: 'standard-array', label: 'Standard Array' },
  { id: 'point-buy', label: 'Point Buy' },
  { id: 'manual', label: 'Manual' },
]

const parseScore = (raw: string, fallback: number): number => {
  const value = Number.parseInt(raw, 10)
  return Number.isInteger(value) ? value : fallback
}

type Props = {
  draft: CampaignPackDraft
  onPatch: (next: Partial<CampaignPackDraft>) => void
  onNameChange: (name: string) => void
  onEditId: (id: string) => void
}

const NumberField = ({ label, value, onChange, inputId }: {
  label: string
  value: string
  onChange: (value: string) => void
  inputId: string
}) => {
  return <CampaignField label={label} inputId={inputId}>
    <input id={inputId} className="campaign-panel-input" type="number" value={value}
      onChange={(event) => onChange(event.target.value)} />
  </CampaignField>
}

export const CampaignPackBasicsSection = ({ draft, onPatch, onNameChange, onEditId }: Props) => {
  const pointBuyMin = parseScore(draft.pointBuyMin, 8)
  const pointBuyMax = parseScore(draft.pointBuyMax, 15)
  const costScores: number[] = []
  for (let score = pointBuyMin; score <= pointBuyMax && score <= 30; score += 1) {
    if (score >= 1) costScores.push(score)
  }

  const setAbilityMethod = (method: CampaignAbilityMethod, checked: boolean) => {
    const selected = new Set(draft.abilityMethods)
    if (checked) selected.add(method)
    else selected.delete(method)
    onPatch({
      abilityMethods: ABILITY_METHOD_OPTIONS.map((option) => option.id).filter((id) => selected.has(id)),
    })
  }

  return <>
    <fieldset className="campaign-editor-section">
      <legend>Details</legend>
      <div className="campaign-editor-grid">
        <CampaignField label="Pack name" inputId="campaign-editor-name">
          <input id="campaign-editor-name" className="campaign-panel-input" type="text"
            value={draft.name} placeholder="My Campaign"
            onChange={(event) => onNameChange(event.target.value)} />
        </CampaignField>
        <div className="campaign-panel-field">
          <label className="campaign-panel-label" htmlFor="campaign-editor-id">Pack id</label>
          <input id="campaign-editor-id" className="campaign-panel-input" type="text"
            value={draft.id} placeholder="my-campaign"
            onChange={(event) => onEditId(event.target.value)} />
          <span className="campaign-panel-hint">Lowercase slug, like “dark-north”.</span>
        </div>
        <NumberField label="Version" value={draft.version}
          onChange={(value) => onPatch({ version: value })} inputId="campaign-editor-version" />
      </div>
      <CampaignField label="Description" inputId="campaign-editor-description">
        <textarea id="campaign-editor-description" className="campaign-panel-textarea" rows={2}
          value={draft.description} onChange={(event) => onPatch({ description: event.target.value })} />
      </CampaignField>
    </fieldset>

    <fieldset className="campaign-editor-section">
      <legend>Creation</legend>
      <div className="campaign-editor-grid">
        <NumberField label="Starting level" value={draft.startingLevel}
          onChange={(value) => onPatch({ startingLevel: value })} inputId="campaign-editor-starting-level" />
        <NumberField label="Starting gold" value={draft.startingGold}
          onChange={(value) => onPatch({ startingGold: value })} inputId="campaign-editor-starting-gold" />
      </div>
      <div className="campaign-panel-field">
        <span className="campaign-panel-label">Ability methods</span>
        <div className="campaign-checkbox-row">
          {ABILITY_METHOD_OPTIONS.map((option) => <label key={option.id} className="campaign-check">
            <input type="checkbox" aria-label={`${option.label} allowed`}
              checked={draft.abilityMethods.includes(option.id)}
              onChange={(event) => setAbilityMethod(option.id, event.target.checked)} />
            <span>{option.label}</span>
          </label>)}
        </div>
      </div>
      <div className="campaign-panel-field">
        <span className="campaign-panel-label">Standard Array scores</span>
        <div className="campaign-editor-grid is-compact">
          {draft.standardArray.map((value, index) => <input key={index} type="number"
            className="campaign-panel-input" aria-label={`Standard Array score ${index + 1}`}
            value={value} onChange={(event) => onPatch({
              standardArray: draft.standardArray.map((entry, i) => i === index ? event.target.value : entry),
            })} />)}
        </div>
        <span className="campaign-panel-hint">6 distinct scores between 3 and 30.</span>
      </div>
      <div className="campaign-editor-grid">
        <NumberField label="Point Buy budget" value={draft.pointBuyBudget}
          onChange={(value) => onPatch({ pointBuyBudget: value })} inputId="campaign-editor-point-buy-budget" />
        <NumberField label="Point Buy minimum" value={draft.pointBuyMin}
          onChange={(value) => onPatch({ pointBuyMin: value })} inputId="campaign-editor-point-buy-min" />
        <NumberField label="Point Buy maximum" value={draft.pointBuyMax}
          onChange={(value) => onPatch({ pointBuyMax: value })} inputId="campaign-editor-point-buy-max" />
      </div>
      <div className="campaign-panel-field">
        <span className="campaign-panel-label">Point Buy cost per score</span>
        <div className="campaign-editor-grid is-compact">
          {costScores.map((score) => <label key={score} className="campaign-cost-field">
            <span>{score}</span>
            <input type="number" className="campaign-panel-input" aria-label={`Point Buy cost for score ${score}`}
              value={draft.pointBuyCosts[String(score)] ?? ''}
              onChange={(event) => onPatch({
                pointBuyCosts: { ...draft.pointBuyCosts, [String(score)]: event.target.value },
              })} />
          </label>)}
        </div>
        <span className="campaign-panel-hint">Every score in the range needs a cost.</span>
      </div>
      <div className="campaign-editor-grid">
        <NumberField label="Manual minimum" value={draft.manualMin}
          onChange={(value) => onPatch({ manualMin: value })} inputId="campaign-editor-manual-min" />
        <NumberField label="Manual maximum" value={draft.manualMax}
          onChange={(value) => onPatch({ manualMax: value })} inputId="campaign-editor-manual-max" />
      </div>
    </fieldset>

    <fieldset className="campaign-editor-section">
      <legend>Progression</legend>
      <div className="campaign-editor-grid">
        <NumberField label="Max level" value={draft.maxLevel}
          onChange={(value) => onPatch({ maxLevel: value })} inputId="campaign-editor-max-level" />
        <NumberField label="Ability cap" value={draft.abilityCap}
          onChange={(value) => onPatch({ abilityCap: value })} inputId="campaign-editor-ability-cap" />
        <CampaignField label="HP per level after 1st" inputId="campaign-editor-hp-per-level">
          <select id="campaign-editor-hp-per-level" className="campaign-panel-select" value={draft.hpPerLevel}
            onChange={(event) => onPatch({ hpPerLevel: event.target.value === 'maximum' ? 'maximum' : 'average' })}>
            <option value="average">Average</option>
            <option value="maximum">Maximum die</option>
          </select>
        </CampaignField>
      </div>
    </fieldset>
  </>
}
