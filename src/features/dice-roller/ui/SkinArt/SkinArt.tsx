// Picture pieces for art skins. Paths and colours come from the skin config,
// so these components are the same for every art skin.

import type { DiceType } from '../../domain/dice'
import type { ArtSkinConfig } from '../skins'
import './SkinArt.css'

export function SkinDieArt({
  skin,
  dice,
  selected,
}: {
  skin: ArtSkinConfig
  dice: DiceType
  selected: boolean
}) {
  return (
    <span className="dice-slot-art" aria-hidden="true">
      <img
        className="dice-slot-die"
        src={selected ? skin.dice[dice].lit : skin.dice[dice].idle}
        alt=""
        draggable={false}
      />
    </span>
  )
}

export function SkinWreath({ skin }: { skin: ArtSkinConfig }) {
  return (
    <img
      className="dice-result-wreath"
      src={skin.art.wreath}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}

export function SkinSwordsIcon({ skin }: { skin: ArtSkinConfig }) {
  return (
    <img
      className="dice-swords-icon"
      src={skin.art.swords}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}
