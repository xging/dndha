import { DND_2024_PRESET, dnd2024CharacterItems } from '../../../compendium/dnd2024Preset'
import { buildCatalog } from '../../../domain/characterElements'
import { itemSpellLevel, type GameItemDefinition } from '../../../domain/gameContent'
import type { CharacterRecord } from '../../../domain/character'
import type { ClassDefinition, SpeciesDefinition } from '../../../compendium'
import { useI18n } from '../../../i18n/useI18n'
import { ContentRow } from './ContentRow'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'

type Props = {
  character: CharacterRecord
  characterClass?: ClassDefinition
  species?: SpeciesDefinition
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onOpenEditor: (selection: SheetEditorSelection) => void
}

export const SpellTab = ({ character, characterClass, species, updateCharacter, onOpenEditor }: Props) => {
  const { m } = useI18n()
  const definitions = buildCatalog(
    character, DND_2024_PRESET, dnd2024CharacterItems(character, characterClass, species), [],
  ).filter(({ onCharacter }) => onCharacter)
    .filter(({ definition }) => definition.category === 'spell')
    .map(({ definition }) => definition)
  const groups = new Map<number | null, GameItemDefinition[]>()
  for (const item of definitions) {
    const level = itemSpellLevel(item)
    groups.set(level, [...(groups.get(level) ?? []), item])
  }
  const sortedGroups = [...groups].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))

  return <section className="short-panel" aria-label={m.spells}>
    <div className="content-heading">
      <h2>{m.spells} <span className="content-count">{definitions.length}</span></h2>
      <button type="button" className="short-icon-btn" aria-label={m.catalog.spellSettings}
        onClick={() => onOpenEditor({ kind: 'spellMechanics' })}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 12l2-1-2-4-2 1-2-1V5H9v2L7 8 5 7l-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h6v-2l2-1 2 1 2-4-2-1z" /></svg>
      </button>
    </div>
    <button type="button" className="sheet-btn content-add" onClick={() => onOpenEditor({ kind: 'spells' })}>
      + {m.catalog.addSpell}
    </button>
    {sortedGroups.length === 0 ? <div className="short-empty-state"><p>{m.noSpells}</p></div>
      : sortedGroups.map(([level, spells]) => <div className="content-group" key={level ?? 'unleveled'}>
        <h3>{level === null ? m.unleveled : level === 0 ? m.cantrips : m.spellLevel(level)}</h3>
        <ul className="content-list">
          {spells.map((item) => {
            const known = character.spells.find((entry) => entry.spellId === item.id)
            const prepared = known ? known.alwaysPrepared || known.prepared :
              character.elements?.find(({ definition }) => definition.id === item.id)?.prepared
            const range = item.properties?.find(({ name }) => name === 'Range')?.value
            return <ContentRow key={item.id} item={item} metadata={[item.type, range].filter(Boolean).join(' · ')}
              active={prepared || character.concentrationSpellId === item.id} updateCharacter={updateCharacter}
              onOpen={() => onOpenEditor({ kind: 'spellDetails', id: item.id })} />
          })}
        </ul>
      </div>)}
  </section>
}
