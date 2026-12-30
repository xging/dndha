import { useState } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import { FreeField } from './FreeField'

type ActiveEffectsEditorProps = {
  character: CharacterRecord
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}

export const ActiveEffectsEditor = ({ character, updateCharacter }: ActiveEffectsEditorProps) => {
  const [effectName, setEffectName] = useState('')

  const addEffect = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = effectName.trim()
    if (!name) return
    updateCharacter((current) => ({
      ...current,
      activeEffects: [...new Set([...(current.activeEffects ?? []), name])],
    }))
    setEffectName('')
  }

  return (
    <>
      <ul>
        {character.activeEffects?.map((effect) => (
          <li key={effect}>
            {effect}
            <button
              type="button"
              className="sheet-chip-btn"
              aria-label={`Remove ${effect}`}
              onClick={() => updateCharacter((current) => ({
                ...current,
                activeEffects: current.activeEffects?.filter((name) => name !== effect),
              }))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={addEffect}>
        <FreeField label="Condition or effect">
          <input value={effectName} onChange={(event) => setEffectName(event.target.value)} />
        </FreeField>
        <button type="submit" className="sheet-btn" disabled={!effectName.trim()}>
          Add effect
        </button>
      </form>
    </>
  )
}
