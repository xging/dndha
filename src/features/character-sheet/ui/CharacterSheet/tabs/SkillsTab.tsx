import { SKILLS, type ClassDefinition, type SpeciesDefinition } from '../../../compendium'
import { DND_2024_PRESET, dnd2024CharacterItems } from '../../../compendium/dnd2024Preset'
import { ABILITY_IDS, createFreeCharacterData, type AbilityId, type CharacterRecord, type ItemBonuses } from '../../../domain/character'
import { buildCatalog } from '../../../domain/characterElements'
import { characterResources, hasSavingThrowProficiency, isAbilityAssigned } from '../../../domain/characterProfile'
import { equipmentBonusSources, freeStatBreakdown } from '../../../domain/equipmentStats'
import type { GameItemCategory } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { proficiencyBonus, savingThrowBonus, skillBonus } from '../../../rules/engine'
import { ABILITY_LABELS, formatSigned } from '../../CharacterCreator/creatorModel'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'
import { ContentRow } from './ContentRow'

const OTHER_CATEGORIES: readonly GameItemCategory[] = ['ability', 'feature', 'trait', 'custom']

type Props = {
  character: CharacterRecord
  abilities: Record<AbilityId, number>
  characterClass?: ClassDefinition
  species?: SpeciesDefinition
  savingThrowItemBonus?: number
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onOpenEditor: (selection: SheetEditorSelection) => void
  onAdjustFreeResource?: (resourceId: string, delta: number) => void
}

export const SkillsTab = ({
  character, abilities, characterClass, species, savingThrowItemBonus, updateCharacter, onOpenEditor, onAdjustFreeResource,
}: Props) => {
  const { m } = useI18n()
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const sources = free ? equipmentBonusSources(character) : []
  const selected = buildCatalog(character, DND_2024_PRESET, dnd2024CharacterItems(character, characterClass, species), [])
    .filter(({ onCharacter }) => onCharacter)
  const selectedSkills = selected.filter(({ definition }) => definition.category === 'skill')
  const selectedAbilities = selected.filter(({ definition }) => OTHER_CATEGORIES.includes(definition.category))
  const resources = characterResources(character)
  const freeMetric = (base: number | null, key: keyof ItemBonuses, signed = false) => {
    const { total, assigned } = freeStatBreakdown(base, sources, key)
    return !assigned ? '—' : signed ? formatSigned(total) : String(total)
  }
  const bonusForSkill = (skill: (typeof SKILLS)[number]) => {
    if (free) return free.skillBonuses[skill.id] ?? null
    if (!isAbilityAssigned(character, skill.ability)) return null
    const record = character.skills.find((entry) => entry.skillId === skill.id)
    return skillBonus({
      score: abilities[skill.ability], level: character.level,
      proficiency: record?.proficiency ?? 'none', customBonus: record?.customBonus ?? 0,
    })
  }

  return <section className="short-panel" aria-label={`${m.skills}, ${m.featuresTitle}`}>
    <div className="short-section-block">
      <div className="content-heading"><h2>{m.skills} <span className="content-count">{selectedSkills.length}</span></h2></div>
      <button type="button" className="sheet-btn content-add"
        onClick={() => onOpenEditor({ kind: 'skills' })}>+ {m.catalog.addSkill}</button>
      {selectedSkills.length === 0 ? <p className="sheet-empty">{m.skillsEmpty}</p> : <ul className="content-list">
        {selectedSkills.map(({ definition: item, removable }) => {
          const skill = item.source.kind === 'preset' ? SKILLS.find((entry) => entry.id === item.id) : undefined
          const bonus = skill ? bonusForSkill(skill) : null
          const proficiency = character.skills.find((entry) => entry.skillId === item.id)?.proficiency
          return <ContentRow key={item.id} item={item} removable={removable}
            metadata={skill ? [skill.ability.toUpperCase(), bonus === null ? '—' : formatSigned(bonus)].join(' · ') : item.type}
            active={proficiency === 'expertise' || proficiency === 'proficient'} updateCharacter={updateCharacter}
            onOpen={() => onOpenEditor(skill ? { kind: 'skill', id: item.id } : { kind: 'contentDetails', id: item.id })} />
        })}
      </ul>}
    </div>

    <div className="short-section-block">
      <div className="content-heading"><h2>{m.featuresTitle} <span className="content-count">{selectedAbilities.length}</span></h2></div>
      <button type="button" className="sheet-btn content-add"
        onClick={() => onOpenEditor({ kind: 'abilities' })}>+ {m.catalog.addAbility}</button>
      {selectedAbilities.length === 0 ? <p className="sheet-empty">{m.featuresEmpty}</p> : <ul className="content-list">
        {selectedAbilities.map(({ definition: item, removable }) =>
          <ContentRow key={`${item.category}:${item.id}`} item={item} removable={removable}
            metadata={item.type ?? m.catalog.categories[item.category]} updateCharacter={updateCharacter}
            onOpen={() => onOpenEditor({ kind: 'contentDetails', id: item.id })} />)}
      </ul>}
    </div>

    <div className="short-section-block">
      <h2 className="sheet-section-title">{m.savingThrows}</h2>
      <ul className="sheet-list sheet-saving-list">
        {ABILITY_IDS.map((ability) => {
          const bonus = free ? freeMetric(free.savingThrows[ability] ?? null, 'savingThrows', true) :
            !isAbilityAssigned(character, ability) ? '—' : formatSigned(savingThrowBonus({
              score: abilities[ability], proficient: hasSavingThrowProficiency(character, ability, characterClass?.savingThrows),
              level: character.level, miscBonus: savingThrowItemBonus,
            }))
          return <li key={ability}>
            <button type="button" className="sheet-list-row" onClick={() => onOpenEditor({ kind: 'savingThrow', ability })}>
              <span className="sheet-list-label">{ABILITY_LABELS[ability]}</span>
              <strong className="sheet-list-bonus">{bonus}</strong>
            </button>
          </li>
        })}
      </ul>
    </div>
    <section className="short-section-block">
      <h2 className="sheet-section-title">{m.passiveScores}</h2>
      <dl className="sheet-list sheet-passive-list">{SKILLS.filter(skill => ['perception', 'insight', 'investigation'].includes(skill.id)).map(skill => {
        const bonus = bonusForSkill(skill)
        return <div key={skill.id} className="sheet-list-row"><dt>{skill.name}</dt><dd>{bonus === null ? '—' : 10 + bonus}</dd></div>
      })}</dl>
      <h2 className="sheet-section-title">{m.proficiencies}</h2>
      {!free && <p>Proficiency Bonus {formatSigned(proficiencyBonus(character.level))}</p>}
      <p>{characterClass && [...characterClass.armorProficiencies, ...characterClass.weaponProficiencies,
        ...(characterClass.toolProficiencies ?? [])].join(', ')}</p>
      <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'profile' })}>
        Languages · {character.profile?.languages.join(', ') || 'Edit'}
      </button>
    </section>
    <div className="short-section-block">
      <h2 className="sheet-section-title">{m.resources}</h2>
      <button type="button" className="sheet-btn" onClick={() => onOpenEditor({ kind: 'resources' })}>{m.manageResources}</button>
      <ul className="sheet-feature-list">
        {resources.map((resource) => <li key={resource.id} className="sheet-feature-item has-uses">
          <span className="sheet-feature-name">{resource.name}</span>
          <div className="sheet-feature-uses">
            <button type="button" className="sheet-chip-btn" disabled={resource.current === 0}
              aria-label={m.decreaseResource(resource.name)} onClick={() => onAdjustFreeResource?.(resource.id, -1)}>−</button>
            <span>{resource.current}/{resource.max}</span>
            <button type="button" className="sheet-chip-btn" disabled={resource.current === resource.max}
              aria-label={m.increaseResource(resource.name)} onClick={() => onAdjustFreeResource?.(resource.id, 1)}>+</button>
          </div>
        </li>)}
      </ul>
    </div>
  </section>
}
