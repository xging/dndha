import type { CharacterRecord } from '../../../domain/character'
import { FreeNumberField } from './FreeNumberField'

type CharacterRecordNumberFieldProps = {
  label: string
  value: number | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  change: (current: CharacterRecord, value: number | null) => CharacterRecord
  required?: boolean
  min?: number
  max?: number
}

export const CharacterRecordNumberField = ({
  label,
  value,
  updateCharacter,
  change,
  required = false,
  min,
  max,
}: CharacterRecordNumberFieldProps) => (
  <FreeNumberField
    label={label}
    value={value}
    optional={!required}
    min={min}
    max={max}
    onCommit={(next) => updateCharacter((current) => change(current, next))}
  />
)
