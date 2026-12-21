import type { CSSProperties } from 'react'
import type { ArtSkinConfig } from '../skins'

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

// Exposes a skin as CSS variables on the dice roller root:
// --skin-<palette key>, --art-<slot>, --skin-font.
export function skinStyle(skin: ArtSkinConfig): CSSProperties {
  const vars: Record<string, string> = { '--skin-font': skin.font }
  for (const [key, value] of Object.entries(skin.palette)) {
    vars[`--skin-${kebab(key)}`] = value
  }
  for (const [slot, url] of Object.entries(skin.art)) {
    vars[`--art-${kebab(slot)}`] = `url("${url}")`
  }
  return vars as CSSProperties
}
