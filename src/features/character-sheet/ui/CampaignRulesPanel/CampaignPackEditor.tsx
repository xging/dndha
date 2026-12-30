import { useMemo, useState } from 'react'
import { BACKGROUNDS } from '../../compendium/backgrounds'
import { CLASSES } from '../../compendium/classes'
import { SPECIES } from '../../compendium/species'
import type { SpeciesDefinition } from '../../compendium/species'
import {
  CAMPAIGN_HIT_DIE_SIZES,
  diffCampaignPack,
  slugifyCampaignPackId,
  validateCampaignPack,
  type CampaignAbilityMethod,
  type CampaignPackValidationError,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import {
  blankAddedSpeciesDraft,
  buildCampaignPackFromDraft,
  type AddedSpeciesDraft,
  type CampaignPackDraft,
} from './campaignPackEditorModel'

export type CampaignPackEditorProps = {
  initialDraft: CampaignPackDraft
  heading: string
  onSave: (pack: CampaignRulesPack) => void
  onCancel: () => void
}

const ABILITY_METHOD_OPTIONS: readonly { id: CampaignAbilityMethod; label: string }[] = [
  { id: 'standard-array', label: 'Standard Array' },
  { id: 'point-buy', label: 'Point Buy' },
  { id: 'manual', label: 'Manual' },
]

const SPECIES_SIZES: readonly SpeciesDefinition['size'][] = ['Small', 'Medium', 'Large', 'Small or Medium']

function toggleId(list: string[], id: string, checked: boolean): string[] {
  if (checked) return list.includes(id) ? list : [...list, id]
  return list.filter((entry) => entry !== id)
}

function parseScore(raw: string, fallback: number): number {
  const value = Number.parseInt(raw, 10)
  return Number.isInteger(value) ? value : fallback
}

export function CampaignPackEditor({
  initialDraft,
  heading,
  onSave,
  onCancel,
}: CampaignPackEditorProps) {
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

  const setAbilityMethod = (method: CampaignAbilityMethod, checked: boolean) => {
    const selected = new Set(draft.abilityMethods)
    if (checked) selected.add(method)
    else selected.delete(method)
    patch({
      abilityMethods: ABILITY_METHOD_OPTIONS.map((option) => option.id).filter((id) =>
        selected.has(id),
      ),
    })
  }

  const setAddedSpecies = (index: number, next: Partial<AddedSpeciesDraft>) =>
    patch({
      addedSpecies: draft.addedSpecies.map((species, i) =>
        i === index ? { ...species, ...next } : species,
      ),
    })

  const pointBuyMin = parseScore(draft.pointBuyMin, 8)
  const pointBuyMax = parseScore(draft.pointBuyMax, 15)
  const costScores: number[] = []
  for (let score = pointBuyMin; score <= pointBuyMax && score <= 30; score += 1) {
    if (score >= 1) costScores.push(score)
  }

  const numberField = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    inputId: string,
  ) => (
    <label className="campaign-panel-field" htmlFor={inputId}>
      <span className="campaign-panel-label">{label}</span>
      <input
        id={inputId}
        className="campaign-panel-input"
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )

  return (
    <form className="campaign-editor" onSubmit={handleSave} aria-label={heading}>
      <h3 className="campaign-editor-title">{heading}</h3>

      <fieldset className="campaign-editor-section">
        <legend>Details</legend>
        <div className="campaign-editor-grid">
          <label className="campaign-panel-field" htmlFor="campaign-editor-name">
            <span className="campaign-panel-label">Pack name</span>
            <input
              id="campaign-editor-name"
              className="campaign-panel-input"
              type="text"
              value={draft.name}
              placeholder="My Campaign"
              onChange={(event) => handleNameChange(event.target.value)}
            />
          </label>
          <div className="campaign-panel-field">
            <label className="campaign-panel-label" htmlFor="campaign-editor-id">
              Pack id
            </label>
            <input
              id="campaign-editor-id"
              className="campaign-panel-input"
              type="text"
              value={draft.id}
              placeholder="my-campaign"
              onChange={(event) => {
                setIdEdited(true)
                patch({ id: event.target.value })
              }}
            />
            <span className="campaign-panel-hint">Lowercase slug, like “dark-north”.</span>
          </div>
          {numberField('Version', draft.version, (value) => patch({ version: value }), 'campaign-editor-version')}
        </div>
        <label className="campaign-panel-field" htmlFor="campaign-editor-description">
          <span className="campaign-panel-label">Description</span>
          <textarea
            id="campaign-editor-description"
            className="campaign-panel-textarea"
            rows={2}
            value={draft.description}
            onChange={(event) => patch({ description: event.target.value })}
          />
        </label>
      </fieldset>

      <fieldset className="campaign-editor-section">
        <legend>Creation</legend>
        <div className="campaign-editor-grid">
          {numberField(
            'Starting level',
            draft.startingLevel,
            (value) => patch({ startingLevel: value }),
            'campaign-editor-starting-level',
          )}
          {numberField(
            'Starting gold',
            draft.startingGold,
            (value) => patch({ startingGold: value }),
            'campaign-editor-starting-gold',
          )}
        </div>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Ability methods</span>
          <div className="campaign-checkbox-row">
            {ABILITY_METHOD_OPTIONS.map((option) => (
              <label key={option.id} className="campaign-check">
                <input
                  type="checkbox"
                  aria-label={`${option.label} allowed`}
                  checked={draft.abilityMethods.includes(option.id)}
                  onChange={(event) => setAbilityMethod(option.id, event.target.checked)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Standard Array scores</span>
          <div className="campaign-editor-grid is-compact">
            {draft.standardArray.map((value, index) => (
              <input
                key={index}
                type="number"
                className="campaign-panel-input"
                aria-label={`Standard Array score ${index + 1}`}
                value={value}
                onChange={(event) =>
                  patch({
                    standardArray: draft.standardArray.map((entry, i) =>
                      i === index ? event.target.value : entry,
                    ),
                  })
                }
              />
            ))}
          </div>
          <span className="campaign-panel-hint">6 distinct scores between 3 and 30.</span>
        </div>

        <div className="campaign-editor-grid">
          {numberField(
            'Point Buy budget',
            draft.pointBuyBudget,
            (value) => patch({ pointBuyBudget: value }),
            'campaign-editor-point-buy-budget',
          )}
          {numberField(
            'Point Buy minimum',
            draft.pointBuyMin,
            (value) => patch({ pointBuyMin: value }),
            'campaign-editor-point-buy-min',
          )}
          {numberField(
            'Point Buy maximum',
            draft.pointBuyMax,
            (value) => patch({ pointBuyMax: value }),
            'campaign-editor-point-buy-max',
          )}
        </div>
        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Point Buy cost per score</span>
          <div className="campaign-editor-grid is-compact">
            {costScores.map((score) => (
              <label key={score} className="campaign-cost-field">
                <span>{score}</span>
                <input
                  type="number"
                  className="campaign-panel-input"
                  aria-label={`Point Buy cost for score ${score}`}
                  value={draft.pointBuyCosts[String(score)] ?? ''}
                  onChange={(event) =>
                    patch({
                      pointBuyCosts: {
                        ...draft.pointBuyCosts,
                        [String(score)]: event.target.value,
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <span className="campaign-panel-hint">Every score in the range needs a cost.</span>
        </div>

        <div className="campaign-editor-grid">
          {numberField(
            'Manual minimum',
            draft.manualMin,
            (value) => patch({ manualMin: value }),
            'campaign-editor-manual-min',
          )}
          {numberField(
            'Manual maximum',
            draft.manualMax,
            (value) => patch({ manualMax: value }),
            'campaign-editor-manual-max',
          )}
        </div>
      </fieldset>

      <fieldset className="campaign-editor-section">
        <legend>Progression</legend>
        <div className="campaign-editor-grid">
          {numberField(
            'Max level',
            draft.maxLevel,
            (value) => patch({ maxLevel: value }),
            'campaign-editor-max-level',
          )}
          {numberField(
            'Ability cap',
            draft.abilityCap,
            (value) => patch({ abilityCap: value }),
            'campaign-editor-ability-cap',
          )}
          <label className="campaign-panel-field" htmlFor="campaign-editor-hp-per-level">
            <span className="campaign-panel-label">HP per level after 1st</span>
            <select
              id="campaign-editor-hp-per-level"
              className="campaign-panel-select"
              value={draft.hpPerLevel}
              onChange={(event) =>
                patch({ hpPerLevel: event.target.value as CampaignPackDraft['hpPerLevel'] })
              }
            >
              <option value="average">Average</option>
              <option value="maximum">Maximum die</option>
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="campaign-editor-section">
        <legend>Content</legend>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Disable species</span>
          <div className="campaign-checkbox-list">
            {SPECIES.map((species) => (
              <label key={species.id} className="campaign-check">
                <input
                  type="checkbox"
                  aria-label={`Disable species ${species.name}`}
                  checked={draft.disabledSpeciesIds.includes(species.id)}
                  onChange={(event) =>
                    patch({
                      disabledSpeciesIds: toggleId(
                        draft.disabledSpeciesIds,
                        species.id,
                        event.target.checked,
                      ),
                    })
                  }
                />
                <span>{species.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Classes</span>
          <div className="campaign-checkbox-list">
            {CLASSES.map((cls) => (
              <div key={cls.id} className="campaign-class-row">
                <label className="campaign-check">
                  <input
                    type="checkbox"
                    aria-label={`Disable class ${cls.name}`}
                    checked={draft.disabledClassIds.includes(cls.id)}
                    onChange={(event) =>
                      patch({
                        disabledClassIds: toggleId(
                          draft.disabledClassIds,
                          cls.id,
                          event.target.checked,
                        ),
                      })
                    }
                  />
                  <span>{cls.name}</span>
                </label>
                <select
                  className="campaign-panel-select"
                  aria-label={`Hit die override for ${cls.name}`}
                  value={draft.classHitDice[cls.id] ?? ''}
                  onChange={(event) =>
                    patch({
                      classHitDice: { ...draft.classHitDice, [cls.id]: event.target.value },
                    })
                  }
                >
                  <option value="">d{cls.hitDie} (base)</option>
                  {CAMPAIGN_HIT_DIE_SIZES.map((hitDie) => (
                    <option key={hitDie} value={hitDie}>
                      d{hitDie}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Disable backgrounds</span>
          <div className="campaign-checkbox-list">
            {BACKGROUNDS.map((background) => (
              <label key={background.id} className="campaign-check">
                <input
                  type="checkbox"
                  aria-label={`Disable background ${background.name}`}
                  checked={draft.disabledBackgroundIds.includes(background.id)}
                  onChange={(event) =>
                    patch({
                      disabledBackgroundIds: toggleId(
                        draft.disabledBackgroundIds,
                        background.id,
                        event.target.checked,
                      ),
                    })
                  }
                />
                <span>{background.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="campaign-panel-field">
          <span className="campaign-panel-label">Added species</span>
          {draft.addedSpecies.map((species, index) => (
            <div key={index} className="campaign-added-species">
              <div className="campaign-editor-grid">
                <label className="campaign-panel-field">
                  <span className="campaign-panel-label">Species id</span>
                  <input
                    className="campaign-panel-input"
                    type="text"
                    aria-label={`Added species ${index + 1} id`}
                    placeholder="frostborn"
                    value={species.id}
                    onChange={(event) => setAddedSpecies(index, { id: event.target.value })}
                  />
                </label>
                <label className="campaign-panel-field">
                  <span className="campaign-panel-label">Species name</span>
                  <input
                    className="campaign-panel-input"
                    type="text"
                    aria-label={`Added species ${index + 1} name`}
                    placeholder="Frostborn"
                    value={species.name}
                    onChange={(event) => setAddedSpecies(index, { name: event.target.value })}
                  />
                </label>
                <label className="campaign-panel-field">
                  <span className="campaign-panel-label">Size</span>
                  <select
                    className="campaign-panel-select"
                    aria-label={`Added species ${index + 1} size`}
                    value={species.size}
                    onChange={(event) =>
                      setAddedSpecies(index, {
                        size: event.target.value as SpeciesDefinition['size'],
                      })
                    }
                  >
                    {SPECIES_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="campaign-panel-field">
                  <span className="campaign-panel-label">Speed</span>
                  <input
                    className="campaign-panel-input"
                    type="number"
                    aria-label={`Added species ${index + 1} speed`}
                    value={species.speed}
                    onChange={(event) => setAddedSpecies(index, { speed: event.target.value })}
                  />
                </label>
                <label className="campaign-panel-field is-wide">
                  <span className="campaign-panel-label">Languages (comma-separated)</span>
                  <input
                    className="campaign-panel-input"
                    type="text"
                    aria-label={`Added species ${index + 1} languages`}
                    placeholder="Common, Elvish"
                    value={species.languages}
                    onChange={(event) =>
                      setAddedSpecies(index, { languages: event.target.value })
                    }
                  />
                </label>
              </div>
              {species.traits.map((trait, traitIndex) => (
                <div key={traitIndex} className="campaign-trait-row">
                  <label className="campaign-panel-field">
                    <span className="campaign-panel-label">Trait name</span>
                    <input
                      className="campaign-panel-input"
                      type="text"
                      aria-label={`Trait ${traitIndex + 1} name for added species ${index + 1}`}
                      value={trait.name}
                      onChange={(event) =>
                        setAddedSpecies(index, {
                          traits: species.traits.map((entry, i) =>
                            i === traitIndex ? { ...entry, name: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="campaign-panel-field is-wide">
                    <span className="campaign-panel-label">Trait description</span>
                    <input
                      className="campaign-panel-input"
                      type="text"
                      aria-label={`Trait ${traitIndex + 1} description for added species ${index + 1}`}
                      value={trait.description}
                      onChange={(event) =>
                        setAddedSpecies(index, {
                          traits: species.traits.map((entry, i) =>
                            i === traitIndex
                              ? { ...entry, description: event.target.value }
                              : entry,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="campaign-panel-btn"
                    aria-label={`Remove trait ${traitIndex + 1} from added species ${index + 1}`}
                    onClick={() =>
                      setAddedSpecies(index, {
                        traits: species.traits.filter((_, i) => i !== traitIndex),
                      })
                    }
                  >
                    Remove trait
                  </button>
                </div>
              ))}
              <div className="campaign-panel-actions">
                <button
                  type="button"
                  className="campaign-panel-btn"
                  onClick={() =>
                    setAddedSpecies(index, {
                      traits: [...species.traits, { name: '', description: '' }],
                    })
                  }
                >
                  Add trait
                </button>
                <button
                  type="button"
                  className="campaign-panel-btn is-danger"
                  aria-label={`Remove added species ${index + 1}`}
                  onClick={() =>
                    patch({
                      addedSpecies: draft.addedSpecies.filter((_, i) => i !== index),
                    })
                  }
                >
                  Remove species
                </button>
              </div>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="campaign-panel-btn"
              onClick={() =>
                patch({ addedSpecies: [...draft.addedSpecies, blankAddedSpeciesDraft()] })
              }
            >
              Add species
            </button>
          </div>
        </div>
      </fieldset>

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
