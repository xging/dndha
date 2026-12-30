import type { CSSProperties } from 'react'
import type { SnackbarPhase } from '../hooks/useCompanions'
import type { CompanionMessage } from '../types/companion'
import { CompanionAvatar } from './CompanionAvatar'
import './CompanionSnackbar.css'

export type CompanionSnackbarProps = {
  message: CompanionMessage | null
  phase: SnackbarPhase
}

export const CompanionSnackbar = ({ message, phase }: CompanionSnackbarProps) => {
  if (!message || phase === 'hidden') return null

  return (
    <aside
      className={`companion-snackbar is-${phase} is-${message.character.id}`}
      style={
        {
          '--companion-accent': message.character.accent,
          '--companion-glow': message.character.glow,
        } as CSSProperties
      }
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <CompanionAvatar character={message.character} />
      <div className="companion-snackbar-body">
        <span className="companion-snackbar-name">{message.character.name}</span>
        <p className="companion-snackbar-text">{message.text}</p>
      </div>
    </aside>
  )
}
