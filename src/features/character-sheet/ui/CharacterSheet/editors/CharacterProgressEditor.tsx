import type { ResolvedCampaignRules } from '../../../domain/campaignRules'
import type { CharacterRecord } from '../../../domain/character'
import { subclassAvailable } from '../../../domain/characterProfile'
import { FreeField } from './FreeField'
import { CharacterRecordNumberField } from './CharacterRecordNumberField'

type CharacterProgressEditorProps = {
  character: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

export const CharacterProgressEditor = ({
  character,
  campaignRules,
  updateCharacter,
}: CharacterProgressEditorProps) => {
  const isFree = character.ruleset === 'free'

  return (
    <>
      {!isFree && (
        <fieldset>
          <legend>Level-up rules</legend>
          <FreeField label="Automation">
            <select
              value={character.automationMode ?? 'automatic'}
              onChange={(event) => {
                const automationMode = event.target.value === 'manual' ? 'manual' : 'automatic'
                updateCharacter((current) => ({ ...current, automationMode }))
              }}
            >
              <option value="manual">Manual</option>
              <option value="automatic">Automatic (with confirmation)</option>
            </select>
          </FreeField>
          {([
            ['autoLevelHp', 'Apply HP increases'],
            ['autoLevelAbilities', 'Apply ability increases'],
          ] as const).map(([key, label]) => (
            <label key={key} className="free-check">
              <input
                type="checkbox"
                checked={character[key] !== false}
                onChange={(event) => {
                  const enabled = event.target.checked
                  updateCharacter((current) => ({ ...current, [key]: enabled }))
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <CharacterRecordNumberField
        label="Level"
        value={character.level}
        updateCharacter={updateCharacter}
        change={(current, value) => value === null ? current : {
          ...current,
          level: value,
          hitDiceUsed: Math.min(current.hitDiceUsed, value),
          ...(current.subclassId
            && !subclassAvailable(current.classId, value)
            && value !== current.level
            && {
              subclassId: null,
              ...(current.free && {
                free: {
                  ...current.free,
                  customProfile: {
                    ...current.free.customProfile,
                    subclassId: undefined,
                  },
                },
              }),
            }),
        }}
        required
        min={1}
        max={isFree ? undefined : Math.max(campaignRules?.maxLevel ?? 20, character.level)}
      />
      <CharacterRecordNumberField
        label="Experience"
        value={character.experience}
        updateCharacter={updateCharacter}
        change={(current, value) => value === null ? current : { ...current, experience: value }}
        required
        min={0}
      />
    </>
  )
}
