import type { ReactNode } from 'react'
import './RpgMasthead.css'

export type RpgMastheadProps = {
  title: string
  children?: ReactNode
  secondaryActions?: ReactNode
}

export const RpgMasthead = ({ title, children, secondaryActions }: RpgMastheadProps) => (
  <header className="ds-rpg-masthead">
    <div className="ds-rpg-masthead__banner" aria-hidden="true" />
    <div className="ds-rpg-masthead__content">
      <span className="ds-rpg-masthead__crest" aria-hidden="true" />
      <h1 className="ds-rpg-masthead__title">{title}</h1>
      <div className="ds-rpg-masthead__actions">{children}</div>
      {secondaryActions && <div className="ds-rpg-masthead__secondary-actions">{secondaryActions}</div>}
    </div>
    <div className="ds-rpg-masthead__divider" aria-hidden="true" />
  </header>
)
