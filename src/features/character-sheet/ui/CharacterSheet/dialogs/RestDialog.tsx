import { useState } from 'react'
import type { ClassDefinition } from '../../../compendium'
import { DND_2024_PRESET } from '../../../compendium/dnd2024Preset'
import type { CharacterRecord } from '../../../domain/character'
import { restoreAllUses, restoredNames, restoreElements } from '../../../domain/characterElements'
import { useI18n } from '../../../i18n/useI18n'
import { abilityModifier, applyLongRest, applyShortRest, averageHitDie } from '../../../rules/engine'
import { InfoPanel } from '../../InfoPanel/InfoPanel'

type Props = {
  open: boolean
  character: CharacterRecord
  characterClass?: ClassDefinition
  constitution: number
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export const RestDialog = ({ open, character, characterClass, constitution, updateCharacter, onClose }: Props) => {
  const { m } = useI18n()
  const [restModal, setRestModal] = useState<'choose' | 'short' | 'long'>('choose')
  const [hitDiceToSpend, setHitDiceToSpend] = useState(1)

  if (!open) return null

  const free = character.ruleset === 'free'
  const hitDiceRemaining = Math.max(0, character.level - character.hitDiceUsed)
  const healingPerDie = Math.max(1, averageHitDie(characterClass?.hitDie ?? 8) + abilityModifier(constitution))
  const { short: shortRest, long: longRest } = DND_2024_PRESET.restEvents
  const restEvents = restModal === 'long' ? [shortRest, longRest] : [shortRest]
  const restNames = restoredNames(character, restEvents, DND_2024_PRESET)
  const close = () => {
    setRestModal('choose')
    onClose()
  }
  const confirmFreeRest = () => {
    updateCharacter((current) => restoreAllUses(current, restEvents, DND_2024_PRESET))
    close()
  }
  const confirmShortRest = () => {
    updateCharacter((current) =>
      restoreElements(applyShortRest(current, {
        hitDiceToSpend,
        healingAmount: hitDiceToSpend * healingPerDie,
      }), [shortRest]),
    )
    close()
  }
  const confirmLongRest = () => {
    updateCharacter((current) => restoreElements(applyLongRest(current), [shortRest, longRest]))
    close()
  }

  if (restModal === 'choose') {
    return <InfoPanel content={{ title: m.rest, description: '' }} onClose={close}>
      {!free && <p>{m.hitDiceLine(hitDiceRemaining, character.level, characterClass?.hitDie ?? 8)}</p>}
      <button className="sheet-btn" onClick={() => {
        setHitDiceToSpend(Math.min(1, hitDiceRemaining))
        setRestModal('short')
      }}>{m.shortRest}</button>
      <button className="sheet-btn" onClick={() => setRestModal('long')}>{m.longRest}</button>
    </InfoPanel>
  }

  return <InfoPanel content={{ title: restModal === 'short' ? m.shortRest : m.longRest, description: '' }} onClose={close}>
    {free ? (
      <>
        <p>{m.usesOnlyRest}</p>
        <p>{m.restoredFeatures} {restNames.length > 0 ? restNames.join(', ') : m.none}</p>
        <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmFreeRest}>
          {restModal === 'short' ? m.takeShortRest : m.takeLongRest}
        </button>
      </>
    ) : restModal === 'short' ? (
      <>
        <label className="sheet-rest-dice">
          <span>{m.hitDiceToSpend}</span>
          <input type="number" min={0} max={hitDiceRemaining} value={hitDiceToSpend}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10)
              setHitDiceToSpend(Number.isNaN(parsed) ? 0 : Math.min(hitDiceRemaining, Math.max(0, parsed)))
            }} />
        </label>
        <ul className="sheet-rest-preview">
          <li>{m.hpRecovery(hitDiceToSpend * healingPerDie)}</li>
          <li>{m.hitDiceSpent(hitDiceToSpend)}</li>
          <li>{m.restoredFeatures} {restNames.length > 0 ? restNames.join(', ') : m.none}</li>
        </ul>
        <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmShortRest}>
          {m.takeShortRest}
        </button>
      </>
    ) : (
      <>
        <ul className="sheet-rest-preview">
          <li>{m.hpRestoredTo(character.maxHp)}</li>
          <li>{m.tempHpRemoved}</li>
          <li>{m.hitDiceRestored}</li>
          <li>{m.slotsRestored}</li>
          <li>{m.restFeaturesRestored}</li>
          <li>{m.deathSavesCleared}</li>
        </ul>
        <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirmLongRest}>
          {m.takeLongRest}
        </button>
      </>
    )}
  </InfoPanel>
}
