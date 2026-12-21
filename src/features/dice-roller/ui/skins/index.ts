import { fantasySkin } from './fantasySkin'
import { twitchSkin } from './twitchSkin'
import { UI_SKIN_IDS, type UiSkin, type UiSkinConfig } from './skinTypes'

export * from './skinTypes'

// Record keys force a config for every skin id.
const SKIN_CONFIGS: Record<UiSkin, UiSkinConfig> = {
  twitch: twitchSkin,
  fantasy: fantasySkin,
}

export const UI_SKINS = UI_SKIN_IDS
export const DEFAULT_UI_SKIN: UiSkin = 'twitch'

export const UI_SKIN_OPTIONS: ReadonlyArray<{ id: UiSkin; label: string }> = UI_SKIN_IDS.map(
  (id) => ({ id, label: SKIN_CONFIGS[id].label }),
)

export function getUiSkin(id: UiSkin): UiSkinConfig {
  return SKIN_CONFIGS[id]
}
