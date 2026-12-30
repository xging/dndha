import type { CharacterRecord } from '../../../domain/character'
import type { GameItemDefinition, GameItemProgression } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'
import { FreeField } from '../editors/FreeField'

export const SpellProgression = ({ character, item, upgradeLevel, updateCharacter }: {
  character: CharacterRecord
  item: GameItemDefinition
  upgradeLevel?: number
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) => {
  const { m } = useI18n()
  const t = m.catalog
  const upgrade = item.upgrades?.find((entry) => entry.level === upgradeLevel)
  const scaling = item.scaling?.reduce<GameItemProgression | undefined>((best, entry) =>
    entry.level <= character.level && (!best || entry.level > best.level) ? entry : best, undefined)
  if (!item.upgrades?.length && !scaling) return null
  const effects = (entry: GameItemProgression) => (
    <dl className="catalog-details">
      {([
        [t.damage, entry.damage], [t.range, entry.range], [t.duration, entry.duration],
        [t.targets, entry.targets], [t.effects, entry.effects], [t.customProperties, entry.custom],
      ] as const).filter(([, value]) => value).map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  )
  return <div className="short-spell-progression">
    {item.upgrades?.length ? <>
      <FreeField label={t.chooseUpgrade(item.name)}>
        <select value={upgrade ? String(upgrade.level) : ''} onChange={(event) => {
          const level = event.target.value ? Number(event.target.value) : undefined
          updateCharacter((current) => ({
            ...current,
            spells: current.spells.map((spell) => spell.spellId === item.id ? { ...spell, upgradeLevel: level } : spell),
            elements: current.elements?.map((element) => element.definition.id === item.id
              ? { ...element, upgradeLevel: level } : element),
          }))
        }}>
          <option value="">{t.noUpgrade}</option>
          {[...item.upgrades].sort((a, b) => a.level - b.level).map((entry) =>
            <option key={entry.level} value={entry.level}>{m.lvl(entry.level)}</option>)}
        </select>
      </FreeField>
      {upgrade && effects(upgrade)}
    </> : null}
    {scaling && <div><strong>{t.activeScaling(scaling.level)}</strong>{effects(scaling)}</div>}
  </div>
}
