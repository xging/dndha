import type { ReactNode } from 'react'
import './CharacterStat.css'

export type CharacterStatProps = {
  label: string
  value: ReactNode
}

export const CharacterStat = ({ label, value }: CharacterStatProps) => (
  <div className="ds-character-stat">
    <span className="ds-character-stat__label">{label}</span>
    <strong className="ds-character-stat__value">{value}</strong>
  </div>
)
