import type { CharacterRecord } from '../../../domain/character'
import { hasConfiguredHp } from '../../../domain/characterProfile'
import { useI18n } from '../../../i18n/useI18n'
import { CharacterRecordNumberField } from './CharacterRecordNumberField'

type CharacterHpEditorProps = {
  character: CharacterRecord
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

export const CharacterHpEditor = ({ character, updateCharacter }: CharacterHpEditorProps) => {
  const { locale } = useI18n()
  const isFree = character.ruleset === 'free'
  const ready = hasConfiguredHp(character)

  return (
    <>
      <CharacterRecordNumberField
        label="Maximum HP"
        value={ready ? character.maxHp : null}
        updateCharacter={updateCharacter}
        change={(current, value) => value === null ? current : {
          ...current,
          maxHp: value,
          currentHp: ready ? Math.min(current.currentHp, value) : value,
          ...(!isFree && ready && {
            maxHpOverride: value,
            calculatedMaxHp: current.calculatedMaxHp ?? current.maxHp,
          }),
          ...(current.setup && { setup: { ...current.setup, hpUnset: false } }),
        }}
        required
        min={isFree ? 0 : 1}
      />
      {!isFree && character.maxHpOverride !== undefined && (
        <>
          <small>
            {locale === 'ru' ? 'Расчётный максимум' : 'Calculated maximum'}: {character.calculatedMaxHp}
          </small>
          <button
            type="button"
            className="sheet-btn"
            onClick={() => updateCharacter((current) => {
              if (current.calculatedMaxHp === undefined) {
                throw new Error('Missing calculated maximum HP')
              }
              const { maxHpOverride: _override, calculatedMaxHp, ...rest } = current
              return {
                ...rest,
                maxHp: calculatedMaxHp,
                currentHp: Math.min(current.currentHp, calculatedMaxHp),
              }
            })}
          >
            {locale === 'ru' ? 'Использовать расчётный максимум ОЗ' : 'Use calculated HP maximum'}
          </button>
        </>
      )}
      {ready && (
        <CharacterRecordNumberField
          label="Current HP"
          value={character.currentHp}
          updateCharacter={updateCharacter}
          change={(current, value) => value === null
            ? current
            : { ...current, currentHp: Math.min(current.maxHp, value) }}
          required
          min={0}
          max={character.maxHp}
        />
      )}
      {ready && (
        <CharacterRecordNumberField
          label="Temporary HP"
          value={character.tempHp}
          updateCharacter={updateCharacter}
          change={(current, value) => value === null ? current : { ...current, tempHp: value }}
          required
          min={0}
        />
      )}
    </>
  )
}
