import { useState } from 'react'
import type { CharacterRecord } from '../../../domain/character'
import { pactMagicSlots, updatePactMagic } from '../../../domain/compactProgression'
import { itemSpellLevel, type GameItemDefinition } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { FreeField } from '../editors/FreeField'
import { SpellProgression } from './SpellProgression'

export const SpellCasting = ({ character, item, spellSlots, updateCharacter }: {
  character: CharacterRecord
  item: GameItemDefinition
  spellSlots: readonly number[]
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) => {
  const { m, locale } = useI18n()
  const t = m.catalog
  const [selected, setSelected] = useState('')
  const baseLevel = itemSpellLevel(item)
  const options = spellSlots.flatMap((maximum, index) => {
    const level = index + 1
    const remaining = Math.max(0, maximum - (character.spellSlotOverrides?.[String(index)] ?? 0))
    return baseLevel !== null && baseLevel > 0 && level >= baseLevel && maximum > 0
      ? [{ key: `standard-${index}`, index, level, maximum, remaining, pact: false }] : []
  })
  const pact = pactMagicSlots(character)
  if (pact && baseLevel !== null && baseLevel > 0 && pact.level >= baseLevel && pact.capacity > 0) {
    options.push({ key: 'pact', index: 0, level: pact.level, maximum: pact.capacity,
      remaining: Math.max(0, pact.capacity - pact.spent), pact: true })
  }
  const choice = options.find((option) => option.key === selected && option.remaining > 0) ??
    options.find((option) => option.remaining > 0)
  const higherLevel = item.properties?.find(({ name }) => name === 'Higher level')?.value
  const upgradeLevel = character.spells.find((spell) => spell.spellId === item.id)?.upgradeLevel ??
    character.elements?.find(({ definition }) => definition.id === item.id)?.upgradeLevel
  return (
    <div className="free-card spell-casting">
      <p>{t.castEffectNote}</p>
      {higherLevel && <p>{higherLevel}</p>}
      <SpellProgression character={character} item={item} upgradeLevel={upgradeLevel} updateCharacter={updateCharacter} />
      {choice ? <>
        <FreeField label={t.castSlot}>
          <select value={choice.key} onChange={(event) => setSelected(event.target.value)}>
            {options.map(({ key, level, remaining, maximum, pact: isPact }) =>
              <option key={key} value={key} disabled={!remaining}>
                {t.castSlotOption(level, remaining, maximum)}{isPact ? (locale === 'ru' ? ' (Магия договора)' : ' (Pact Magic)') : ''}
              </option>)}
          </select>
        </FreeField>
        <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) => {
          const stillKnown = current.spells.some((spell) => spell.spellId === item.id) ||
            current.elements?.some(({ definition }) => definition.id === item.id && definition.category === 'spell')
          if (!stillKnown) return current
          if (choice.pact) {
            const currentPact = pactMagicSlots(current)
            if (!currentPact || baseLevel === null || currentPact.level < baseLevel ||
                currentPact.spent >= currentPact.capacity) return current
            return updatePactMagic(current, (state) => ({ ...state, spent: state.spent + 1 }))
          }
          const maximum = (current.spellSlotCapacity ?? spellSlots)[choice.index] ?? 0
          const spent = current.spellSlotOverrides?.[String(choice.index)] ?? 0
          if (spent >= maximum) return current
          return {
            ...current,
            spellSlotOverrides: { ...current.spellSlotOverrides, [String(choice.index)]: spent + 1 },
          }
        })}>{t.castSpell(item.name)}</button>
      </> : <p role="status">{t.noCastSlots}</p>}
    </div>
  )
}
