import { FREQUENCY_CONFIG } from '../engine/companionConfig'
import { COMPANION_FREQUENCIES, type CompanionFrequency } from '../types/companion'

export type CompanionSettingsControlProps = {
  frequency: CompanionFrequency
  onFrequencyChange: (frequency: CompanionFrequency) => void
}

export const CompanionSettingsControl = ({
  frequency,
  onFrequencyChange,
}: CompanionSettingsControlProps) => {
  return (
    <label className="dice-skins-select-row" htmlFor="companion-frequency-select">
      <span>Bim &amp; Bom</span>
      <select
        id="companion-frequency-select"
        className="dice-skins-select"
        value={frequency}
        onChange={(event) => onFrequencyChange(event.target.value as CompanionFrequency)}
      >
        {COMPANION_FREQUENCIES.map((id) => (
          <option key={id} value={id}>
            {FREQUENCY_CONFIG[id].label}
          </option>
        ))}
      </select>
    </label>
  )
}
