import { Badge } from '../../components/Badge/Badge'
import { Card } from '../../components/Card/Card'
import './SpellCard.css'

export type SpellCardProps = {
  name: string
  level: number
  school: string
  description: string
}

export const SpellCard = ({ name, level, school, description }: SpellCardProps) => (
  <Card className="ds-spell-card">
    <header className="ds-spell-card__header">
      <h3 className="ds-spell-card__name">{name}</h3>
      <Badge variant="accent">{level === 0 ? 'Заговор' : `${level} круг`}</Badge>
    </header>
    <Badge>{school}</Badge>
    <p className="ds-spell-card__description">{description}</p>
  </Card>
)
