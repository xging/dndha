import { DND_2024_PRESET } from '../../../compendium/dnd2024Preset'
import { createFreeCharacterData, type AbilityId, type CharacterRecord } from '../../../domain/character'
import { buildCatalog } from '../../../domain/characterElements'
import { pactMagicSlots, updatePactMagic } from '../../../domain/compactProgression'
import { equipmentBonusSources, freeStatBreakdown } from '../../../domain/equipmentStats'
import { useI18n } from '../../../i18n/useI18n'
import { FreeField } from '../editors/FreeField'
import { listLibrary } from '../../../services/elementLibrary'
import { formatSigned } from '../../CharacterCreator/creatorModel'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'

type Props = {
  character: CharacterRecord
  spellSlots: number[]
  spellSaveDC?: number | null
  spellAttack?: number | null
  spellAbility?: AbilityId
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onNavigate: (selection: SheetEditorSelection) => void
  onAdjustSpellSlot: (levelIndex: number, delta: number) => void
}

export const SpellMechanicsEditor = ({
  character, spellSlots, spellSaveDC, spellAttack, spellAbility,
  updateCharacter, onNavigate, onAdjustSpellSlot,
}: Props) => {
  const { m, locale } = useI18n()
  const knownSpells = buildCatalog(character, DND_2024_PRESET, [], listLibrary())
    .filter(({ onCharacter, definition }) => onCharacter && definition.category === 'spell')
    .map(({ definition }) => definition)
  const data = character.free ?? createFreeCharacterData()
  const sources = equipmentBonusSources(character)
  const freeSaveDc = freeStatBreakdown(data.spellSaveDc, sources, 'spellSaveDc')
  const freeAttack = freeStatBreakdown(data.spellAttack, sources, 'spellAttack')
  const isFree = character.ruleset === 'free'
  const saveDc = isFree ? freeSaveDc.assigned ? freeSaveDc.total : null : spellSaveDC
  const attack = isFree ? freeAttack.assigned ? freeAttack.total : null : spellAttack
  const pactSlots = pactMagicSlots(character)

  return <div className="spell-settings">
    <button type="button" className="sheet-btn" onClick={() => onNavigate({ kind: 'spellSlots' })}>{m.manageSlots}</button>
    {spellSlots.some(Boolean) && <div className="short-slots" role="group" aria-label="Spell slots">
      {spellSlots.map((maximum, index) => {
        if (maximum <= 0) return null
        const spent = character.spellSlotOverrides?.[String(index)] ?? 0
        const remaining = Math.max(0, maximum - spent)
        const level = index + 1
        return <div className="short-slot-cell" key={index}>
          <button type="button" className="short-slot-use" aria-label={m.useSlot(level, remaining, maximum)}
            disabled={remaining <= 0} onClick={() => onAdjustSpellSlot(index, 1)}>
            <span>{m.lvl(level)}</span>
            {maximum > 5 ? <span className="short-slot-count">{remaining}/{maximum}</span>
              : <span className="short-pips" aria-hidden="true">
                {Array.from({ length: maximum }, (_, pip) => <i key={pip} className={pip < remaining ? 'is-full' : ''} />)}
              </span>}
          </button>
          <button type="button" className="short-slot-restore" aria-label={m.restoreSlot(level)}
            disabled={spent <= 0} onClick={() => onAdjustSpellSlot(index, -1)}>+</button>
        </div>
      })}
    </div>}
    {pactSlots && <div className="short-slots" role="group" aria-label={locale === 'ru' ? 'Ячейки Магии договора' : 'Pact Magic slots'}>
      <div className="short-slot-cell">
        <button type="button" className="short-slot-use"
          aria-label={locale === 'ru'
            ? `Потратить ячейку договора ${pactSlots.level} уровня, осталось ${Math.max(0, pactSlots.capacity - pactSlots.spent)} из ${pactSlots.capacity}`
            : `Use Pact Magic level ${pactSlots.level} slot, ${Math.max(0, pactSlots.capacity - pactSlots.spent)} of ${pactSlots.capacity} left`}
          disabled={pactSlots.spent >= pactSlots.capacity}
          onClick={() => updateCharacter((current) => {
            const slots = pactMagicSlots(current)
            if (!slots) throw new Error('Pact Magic slots are unavailable')
            return updatePactMagic(current, (state) => ({ ...state, spent: Math.min(slots.capacity, state.spent + 1) }))
          })}>
          <span>{locale === 'ru' ? 'Договор' : 'Pact'} {m.lvl(pactSlots.level)}</span>
          <span className="short-slot-count">{Math.max(0, pactSlots.capacity - pactSlots.spent)}/{pactSlots.capacity}</span>
        </button>
        <button type="button" className="short-slot-restore" aria-label={locale === 'ru'
          ? `Вернуть ячейку договора ${pactSlots.level} уровня` : `Restore Pact Magic level ${pactSlots.level} slot`}
          disabled={pactSlots.spent <= 0}
          onClick={() => updateCharacter((current) => updatePactMagic(current, (state) => ({
            ...state, spent: Math.max(0, state.spent - 1),
          })))}>+</button>
      </div>
    </div>}
    {knownSpells.length > 0 && <FreeField label={m.concentration}>
      <select value={character.concentrationSpellId ?? ''} onChange={(event) => {
        const id = event.target.value || null
        updateCharacter((current) => ({ ...current, concentrationSpellId: id }))
      }}>
        <option value="">{m.none}</option>
        {knownSpells.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </FreeField>}
    <button type="button" className="sheet-btn" onClick={() => onNavigate({ kind: 'spellStat', field: 'spellSaveDc' })}>
      {m.spellSaveDc}: {saveDc ?? '—'}
    </button>
    <button type="button" className="sheet-btn" onClick={() => onNavigate({ kind: 'spellStat', field: 'spellAttack' })}>
      {m.spellAttack}: {attack == null ? '—' : formatSigned(attack)}
    </button>
    {spellAbility && <p>{m.ability}: {spellAbility.toUpperCase()}</p>}
    <button type="button" className="sheet-btn" onClick={() => onNavigate({ kind: 'resources' })}>{m.resources}</button>
  </div>
}
