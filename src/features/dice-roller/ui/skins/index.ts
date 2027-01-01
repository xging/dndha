import { DEFAULT_THEME, findTheme, THEMES } from '../../../../shared/theme/theme.registry'
import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkin, UiSkinConfig } from './skinTypes'

export * from './skinTypes'
export { skinStyle } from './skinStyle'

export const UI_SKIN_IDS = THEMES.map((theme) => theme.id)

export const UI_SKINS = UI_SKIN_IDS
export const DEFAULT_UI_SKIN: UiSkin = DEFAULT_THEME.id

export const UI_SKIN_OPTIONS: ReadonlyArray<{ id: UiSkin; label: string }> = UI_SKIN_IDS.map(
  (id) => ({ id, label: findTheme(id)?.label ?? id }),
)

export const getUiSkin = (id: UiSkin): UiSkinConfig => {
  const theme = findTheme(id) ?? DEFAULT_THEME
  return { ...theme, tokens: { ...DEFAULT_THEME.tokens, ...theme.tokens }, labels: ENGLISH_LABELS }
}
