import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
import { itemSpellLevel, type GameItemDefinition } from '../../domain/gameContent'
import { useI18n } from '../../i18n/useI18n'
import { SpellProgression } from './SpellProgression'

export function SpellCasting({ character, item, spellSlots, pactLevel, updateCharacter }: {
  character: CharacterRecord
  item: GameItemDefinition
  spellSlots: readonly number[]
  pactLevel?: number
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) {
  const { m } = useI18n()
  const t = m.catalog
  const [selected, setSelected] = useState('')
  const baseLevel = itemSpellLevel(item)
  const options = spellSlots.flatMap((maximum, index) => {
    const level = pactLevel ?? index + 1
    const remaining = Math.max(0, maximum - (character.spellSlotOverrides?.[String(index)] ?? 0))
    return baseLevel !== null && baseLevel > 0 && level >= baseLevel && maximum > 0
      ? [{ index, level, maximum, remaining }] : []
  })
  const choice = options.find((option) => String(option.index) === selected && option.remaining > 0) ??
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
        <label className="free-field">
          <span>{t.castSlot}</span>
          <select value={String(choice.index)} onChange={(event) => setSelected(event.target.value)}>
            {options.map(({ index, level, remaining, maximum }) =>
              <option key={index} value={index} disabled={!remaining}>{t.castSlotOption(level, remaining, maximum)}</option>)}
          </select>
        </label>
        <button type="button" className="sheet-btn" onClick={() => updateCharacter((current) => {
          const stillKnown = current.spells.some((spell) => spell.spellId === item.id) ||
            current.elements?.some(({ definition }) => definition.id === item.id && definition.category === 'spell')
          const maximum = (current.spellSlotCapacity ?? spellSlots)[choice.index] ?? 0
          const spent = current.spellSlotOverrides?.[String(choice.index)] ?? 0
          if (!stillKnown || spent >= maximum) return current
          return {
            ...current,
            spellSlotOverrides: { ...current.spellSlotOverrides, [String(choice.index)]: spent + 1 },
          }
        })}>{t.castSpell(item.name)}</button>
      </> : <p role="status">{t.noCastSlots}</p>}
    </div>
  )
}
