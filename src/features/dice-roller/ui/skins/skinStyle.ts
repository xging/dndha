import type { CSSProperties } from 'react'
import type { UiSkinConfig } from './skinTypes'

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

// Exposes a UI skin's tokens as --dice-<token> CSS custom properties on the root.
export const skinStyle = (skin: UiSkinConfig): CSSProperties => {
  const vars: Record<string, string> = { '--dice-color-scheme': skin.colorScheme }
  for (const [key, value] of Object.entries(skin.tokens)) {
    if (typeof value === 'string') vars[`--dice-${kebab(key)}`] = value
  }
  return vars as CSSProperties
}
