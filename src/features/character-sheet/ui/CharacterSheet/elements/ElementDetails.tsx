import type { GameItemDefinition, RecoveryEvent } from '../../../domain/gameContent'
import { useI18n } from '../../../i18n/useI18n'

export const ElementDetails = ({ item, recoveryEvents }: {
  item: GameItemDefinition
  recoveryEvents: readonly RecoveryEvent[]
}) => {
  const { m, locale } = useI18n()
  const t = m.catalog
  const usage = item.usage
  const rows: [string, string][] = [
    [t.source, item.source.name],
    ...(item.type ? [[t.type, item.type] as [string, string]] : []),
    ...(item.group ? [[t.group, item.group] as [string, string]] : []),
    ...(item.properties?.map((property): [string, string] => [t.propertyLabels[property.name] ?? property.name, property.value]) ?? []),
    ...(item.requirements ? [[t.requirements, item.requirements] as [string, string]] : []),
    ...(item.effects ? [[t.effects, item.effects] as [string, string]] : []),
    ...(usage?.limit !== undefined ? [[t.limit, String(usage.limit)] as [string, string]] : []),
    ...(usage?.cost ? [[t.cost, `${usage.cost.amount} ${usage.cost.resource}`] as [string, string]] : []),
    ...(usage?.cooldown ? [[t.cooldown, usage.cooldown] as [string, string]] : []),
    ...(usage?.condition ? [[t.condition, usage.condition] as [string, string]] : []),
    ...(usage?.restoreOn?.length ? [[t.recovery, usage.restoreOn
      .map((id) => recoveryEvents.find((event) => event.id === id)?.name ?? id).join(', ')] as [string, string]] : []),
  ]
  return (
    <>
      {item.description && <p className="free-description">{item.description}</p>}
      {item.source.reviewStatus === 'needs_source_review' && <p>
        {locale === 'ru' ? 'Описание требует проверки по источнику.' : 'Content requires source review.'}
      </p>}
      <dl className="catalog-details">
        {rows.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </>
  )
}
