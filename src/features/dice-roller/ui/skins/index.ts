import { skin1 } from './skin1'
import { skin2 } from './skin2'
import { skin3 } from './skin3'
import { skin4 } from './skin4'
import { skin5 } from './skin5'
import { skin6 } from './skin6'
import type { UiSkin, UiSkinConfig } from './skinTypes'

export * from './skinTypes'
export { skinStyle } from './skinStyle'

// Record keys force a config for every skin id.
const SKIN_CONFIGS: Record<UiSkin, UiSkinConfig> = {
  'skin-1': skin1,
  'skin-2': skin2,
  'skin-3': skin3,
  'skin-4': skin4,
  'skin-5': skin5,
  'skin-6': skin6,
}

export const UI_SKIN_IDS = Object.keys(SKIN_CONFIGS) as UiSkin[]

export const UI_SKINS = UI_SKIN_IDS
export const DEFAULT_UI_SKIN: UiSkin = 'skin-1'

export const UI_SKIN_OPTIONS: ReadonlyArray<{ id: UiSkin; label: string }> = UI_SKIN_IDS.map(
  (id) => ({ id, label: SKIN_CONFIGS[id].label }),
)

export const getUiSkin = (id: UiSkin): UiSkinConfig => {
  return SKIN_CONFIGS[id]
}
