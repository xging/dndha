import { useState } from 'react'
import type { ResolvedCampaignRules } from '../../domain/campaignRules'
import { ABILITY_IDS, type AbilityScores, type CharacterRecord } from '../../domain/character'
import { emptyAbilities, standardArrayAbilities, totalPointBuySpent, ABILITY_LABELS } from '../CharacterCreator/creatorModel'

type Method = 'standard-array' | 'point-buy'

export function AbilityAssignmentTools({ rules, onApply }: {
  rules: ResolvedCampaignRules
  onApply: (change: (current: CharacterRecord) => CharacterRecord) => void
}) {
  const methods = rules.abilityMethods.filter((method): method is Method => method !== 'manual')
  const initialScores = (method: Method) => method === 'point-buy'
    ? emptyAbilities(rules.pointBuy.min) : standardArrayAbilities(rules.standardArray)
  const [method, setMethod] = useState<Method>(methods[0] ?? 'standard-array')
  const [scores, setScores] = useState<AbilityScores>(() => initialScores(method))
  if (methods.length === 0) return null

  const spent = totalPointBuySpent(scores, rules)
  const available = method === 'point-buy'
    ? Object.keys(rules.pointBuy.costs).map(Number).filter((value) => value >= rules.pointBuy.min && value <= rules.pointBuy.max)
    : rules.standardArray
  const canApply = method === 'point-buy' ? spent <= rules.pointBuy.budget :
    new Set(Object.values(scores)).size === ABILITY_IDS.length &&
    ABILITY_IDS.every((ability) => rules.standardArray.includes(scores[ability]))

  return (
    <details className="free-card">
      <summary>Assign Ability Scores</summary>
      <label className="free-field">
        <span>Method</span>
        <select value={method} onChange={(event) => {
          const next = event.target.value as Method
          setMethod(next)
          setScores(initialScores(next))
        }}>
          {methods.map((value) => <option key={value} value={value}>{value === 'point-buy' ? 'Point Buy' : 'Standard Array'}</option>)}
        </select>
      </label>
      {ABILITY_IDS.map((ability) => (
        <label key={ability} className="free-field">
          <span>{ABILITY_LABELS[ability]} Score</span>
          <select value={scores[ability]} onChange={(event) => {
            const value = Number(event.target.value)
            setScores((current) => ({ ...current, [ability]: value }))
          }}>
            {available.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      ))}
      <small>{method === 'point-buy' ? `${spent} / ${rules.pointBuy.budget} points` : 'Use each score once.'}</small>
      <button type="button" className="sheet-btn" disabled={!canApply} onClick={() => onApply((current) => ({
        ...current, abilities: { ...scores }, abilityOverrides: {},
        ...(current.setup && { setup: { ...current.setup, unassignedAbilities: [] } }),
      }))}>Apply Scores</button>
    </details>
  )
}
