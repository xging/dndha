import { Badge } from '../../components/Badge/Badge'
import { Card } from '../../components/Card/Card'
import './DiceResult.css'

export type DiceResultProps = {
  notation: string
  total: number
  results?: number[]
}

export const DiceResult = ({ notation, total, results }: DiceResultProps) => (
  <Card className="ds-dice-result">
    <div className="ds-dice-result__header">
      <Badge variant="accent">{notation}</Badge>
      {results && <span className="ds-dice-result__rolls">{results.join(' + ')}</span>}
    </div>
    <strong className="ds-dice-result__total">{total}</strong>
  </Card>
)
