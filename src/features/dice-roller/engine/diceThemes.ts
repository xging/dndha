// Single source of truth for 3D dice themes.
// To add a theme: drop its folder into public/assets/dice-box/themes/ and add
// one entry here. Labels, picker options, validation, and the DiceThemeName
// type all derive from this list.
export const DICE_THEME_DEFINITIONS = [
  { id: 'default', label: 'Classic', enabled: true },
  { id: 'rust', label: 'Rust', enabled: true },
  { id: 'gemstone', label: 'Gemstone', enabled: true },
  { id: 'diceOfRolling', label: 'Dice of Rolling', enabled: true },
  { id: 'hellforged', label: 'Hellforged', enabled: true },
  { id: 'iceforged', label: 'Iceforged', enabled: true },
  { id: 'color-pop', label: 'Color Pop', enabled: true },
  { id: 'ink-dice', label: 'Ink Dice', enabled: true },
] as const

export type DiceThemeName = (typeof DICE_THEME_DEFINITIONS)[number]['id']

export type DiceThemeDefinition = (typeof DICE_THEME_DEFINITIONS)[number]

export const DICE_THEME_NAMES: DiceThemeName[] = DICE_THEME_DEFINITIONS.map(({ id }) => id)

export const ENABLED_DICE_THEMES: DiceThemeDefinition[] = DICE_THEME_DEFINITIONS.filter(
  (theme) => theme.enabled,
)
