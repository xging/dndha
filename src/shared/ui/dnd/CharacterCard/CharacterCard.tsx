import { Badge } from '../../components/Badge/Badge'
import { Card } from '../../components/Card/Card'
import { CharacterStat } from '../CharacterStat/CharacterStat'
import './CharacterCard.css'

export type CharacterCardProps = {
  name: string
  className: string
  level: number
  hitPoints: number
  armorClass: number
}

export const CharacterCard = ({
  name,
  className,
  level,
  hitPoints,
  armorClass,
}: CharacterCardProps) => (
  <Card className="ds-character-card">
    <header className="ds-character-card__header">
      <h2 className="ds-character-card__name">{name}</h2>
      <Badge variant="accent">{className} | Ур. {level}</Badge>
    </header>
    <div className="ds-character-card__stats">
      <CharacterStat label="Хиты" value={hitPoints} />
      <CharacterStat label="КД" value={armorClass} />
    </div>
  </Card>
)
