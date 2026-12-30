import { BACKGROUNDS } from '../../compendium/backgrounds'
import { CLASSES } from '../../compendium/classes'
import { SPECIES, type SpeciesDefinition } from '../../compendium/species'
import { CAMPAIGN_HIT_DIE_SIZES } from '../../domain/campaignRules'
import {
  blankAddedSpeciesDraft,
  type AddedSpeciesDraft,
  type CampaignPackDraft,
} from './campaignPackEditorModel'
import { CampaignField } from './CampaignField'

type Props = {
  draft: CampaignPackDraft
  onPatch: (next: Partial<CampaignPackDraft>) => void
}

const SPECIES_SIZES: readonly SpeciesDefinition['size'][] = ['Small', 'Medium', 'Large', 'Small or Medium']

const toggleId = (list: string[], id: string, checked: boolean): string[] => {
  if (checked) return list.includes(id) ? list : [...list, id]
  return list.filter((entry) => entry !== id)
}

const AddedSpeciesEditor = ({ species, index, onChange, onRemove }: {
  species: AddedSpeciesDraft
  index: number
  onChange: (next: Partial<AddedSpeciesDraft>) => void
  onRemove: () => void
}) => {
  const setTrait = (traitIndex: number, patch: Partial<AddedSpeciesDraft['traits'][number]>) =>
    onChange({ traits: species.traits.map((trait, i) => i === traitIndex ? { ...trait, ...patch } : trait) })

  return <div className="campaign-added-species">
    <div className="campaign-editor-grid">
      <CampaignField label="Species id">
        <input className="campaign-panel-input" type="text" aria-label={`Added species ${index + 1} id`}
          placeholder="frostborn" value={species.id} onChange={(event) => onChange({ id: event.target.value })} />
      </CampaignField>
      <CampaignField label="Species name">
        <input className="campaign-panel-input" type="text" aria-label={`Added species ${index + 1} name`}
          placeholder="Frostborn" value={species.name} onChange={(event) => onChange({ name: event.target.value })} />
      </CampaignField>
      <CampaignField label="Size">
        <select className="campaign-panel-select" aria-label={`Added species ${index + 1} size`}
          value={species.size} onChange={(event) => onChange({
            size: SPECIES_SIZES.find((size) => size === event.target.value) ?? 'Medium',
          })}>
          {SPECIES_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </CampaignField>
      <CampaignField label="Speed">
        <input className="campaign-panel-input" type="number" aria-label={`Added species ${index + 1} speed`}
          value={species.speed} onChange={(event) => onChange({ speed: event.target.value })} />
      </CampaignField>
      <CampaignField label="Languages (comma-separated)" wide>
        <input className="campaign-panel-input" type="text" aria-label={`Added species ${index + 1} languages`}
          placeholder="Common, Elvish" value={species.languages}
          onChange={(event) => onChange({ languages: event.target.value })} />
      </CampaignField>
    </div>
    {species.traits.map((trait, traitIndex) => <div key={traitIndex} className="campaign-trait-row">
      <CampaignField label="Trait name">
        <input className="campaign-panel-input" type="text"
          aria-label={`Trait ${traitIndex + 1} name for added species ${index + 1}`}
          value={trait.name} onChange={(event) => setTrait(traitIndex, { name: event.target.value })} />
      </CampaignField>
      <CampaignField label="Trait description" wide>
        <input className="campaign-panel-input" type="text"
          aria-label={`Trait ${traitIndex + 1} description for added species ${index + 1}`}
          value={trait.description} onChange={(event) => setTrait(traitIndex, { description: event.target.value })} />
      </CampaignField>
      <button type="button" className="campaign-panel-btn"
        aria-label={`Remove trait ${traitIndex + 1} from added species ${index + 1}`}
        onClick={() => onChange({ traits: species.traits.filter((_, i) => i !== traitIndex) })}>
        Remove trait
      </button>
    </div>)}
    <div className="campaign-panel-actions">
      <button type="button" className="campaign-panel-btn"
        onClick={() => onChange({ traits: [...species.traits, { name: '', description: '' }] })}>Add trait</button>
      <button type="button" className="campaign-panel-btn is-danger" aria-label={`Remove added species ${index + 1}`}
        onClick={onRemove}>Remove species</button>
    </div>
  </div>
}

export const CampaignPackContentSection = ({ draft, onPatch }: Props) => {
  const changeSpecies = (index: number, next: Partial<AddedSpeciesDraft>) =>
    onPatch({ addedSpecies: draft.addedSpecies.map((species, i) => i === index ? { ...species, ...next } : species) })

  return <fieldset className="campaign-editor-section">
    <legend>Content</legend>
    <div className="campaign-panel-field">
      <span className="campaign-panel-label">Disable species</span>
      <div className="campaign-checkbox-list">
        {SPECIES.map((species) => <label key={species.id} className="campaign-check">
          <input type="checkbox" aria-label={`Disable species ${species.name}`}
            checked={draft.disabledSpeciesIds.includes(species.id)}
            onChange={(event) => onPatch({
              disabledSpeciesIds: toggleId(draft.disabledSpeciesIds, species.id, event.target.checked),
            })} />
          <span>{species.name}</span>
        </label>)}
      </div>
    </div>
    <div className="campaign-panel-field">
      <span className="campaign-panel-label">Classes</span>
      <div className="campaign-checkbox-list">
        {CLASSES.map((cls) => <div key={cls.id} className="campaign-class-row">
          <label className="campaign-check">
            <input type="checkbox" aria-label={`Disable class ${cls.name}`}
              checked={draft.disabledClassIds.includes(cls.id)}
              onChange={(event) => onPatch({
                disabledClassIds: toggleId(draft.disabledClassIds, cls.id, event.target.checked),
              })} />
            <span>{cls.name}</span>
          </label>
          <select className="campaign-panel-select" aria-label={`Hit die override for ${cls.name}`}
            value={draft.classHitDice[cls.id] ?? ''}
            onChange={(event) => onPatch({ classHitDice: { ...draft.classHitDice, [cls.id]: event.target.value } })}>
            <option value="">d{cls.hitDie} (base)</option>
            {CAMPAIGN_HIT_DIE_SIZES.map((hitDie) => <option key={hitDie} value={hitDie}>d{hitDie}</option>)}
          </select>
        </div>)}
      </div>
    </div>
    <div className="campaign-panel-field">
      <span className="campaign-panel-label">Disable backgrounds</span>
      <div className="campaign-checkbox-list">
        {BACKGROUNDS.map((background) => <label key={background.id} className="campaign-check">
          <input type="checkbox" aria-label={`Disable background ${background.name}`}
            checked={draft.disabledBackgroundIds.includes(background.id)}
            onChange={(event) => onPatch({
              disabledBackgroundIds: toggleId(draft.disabledBackgroundIds, background.id, event.target.checked),
            })} />
          <span>{background.name}</span>
        </label>)}
      </div>
    </div>
    <div className="campaign-panel-field">
      <span className="campaign-panel-label">Added species</span>
      {draft.addedSpecies.map((species, index) => <AddedSpeciesEditor key={index} species={species} index={index}
        onChange={(next) => changeSpecies(index, next)}
        onRemove={() => onPatch({ addedSpecies: draft.addedSpecies.filter((_, i) => i !== index) })} />)}
      <div>
        <button type="button" className="campaign-panel-btn"
          onClick={() => onPatch({ addedSpecies: [...draft.addedSpecies, blankAddedSpeciesDraft()] })}>
          Add species
        </button>
      </div>
    </div>
  </fieldset>
}
