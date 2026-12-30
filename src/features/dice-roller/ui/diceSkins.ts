import { ENABLED_DICE_THEMES, type DiceThemeName } from '../engine/diceThemes'

// ---------------------------------------------------------------------------
// Dice themes: options for the picker derive from the single registry in
// engine/diceThemes.ts. Disabled themes stay loadable (saved preferences)
// but are not offered in the UI.
// ---------------------------------------------------------------------------

export const DICE_THEME_OPTIONS: ReadonlyArray<{ id: DiceThemeName; label: string }> =
  ENABLED_DICE_THEMES.map(({ id, label }) => ({ id, label }))

// First enabled theme, so the picker always highlights the active skin.
export const DEFAULT_DICE_THEME: DiceThemeName = ENABLED_DICE_THEMES[0].id

// ---------------------------------------------------------------------------
// Table fields (backgrounds + surface acoustics): single registry.
// To add a field: add its images to public/assets/dice-fields/ (WebP) and one
// entry below. Picker options, TableField type, sound profiles, and the
// rendered background all derive from this list — no CSS classes needed.
// ---------------------------------------------------------------------------

export type SurfaceAcoustics = {
  filterFreq: number
  filterQ: number
  toneFreq: number
  decay: number
  gainScale: number
}

export const TABLE_FIELD_DEFINITIONS = [
  {
    id: 'plain',
    label: 'Plain',
    acoustics: { filterFreq: 1800, filterQ: 1.6, toneFreq: 340, decay: 0.05, gainScale: 1 },
  },
  {
    id: 'felt',
    label: 'Felt',
    acoustics: { filterFreq: 950, filterQ: 2.4, toneFreq: 220, decay: 0.08, gainScale: 0.6 },
    backgroundImage:
      'radial-gradient(ellipse at center, #1f4a38 0%, #173a2c 60%, #102a20 100%)',
  },
  {
    id: 'wood',
    label: 'Wood',
    acoustics: { filterFreq: 2100, filterQ: 1.4, toneFreq: 380, decay: 0.045, gainScale: 1.05 },
    backgroundColor: '#382015',
    backgroundImage: 'url("/assets/dice-fields/wood.webp")',
    backgroundImageMobile: 'url("/assets/dice-fields/wood-mobile.webp")',
  },
  {
    id: 'lava',
    label: 'Lava',
    acoustics: { filterFreq: 1600, filterQ: 1.8, toneFreq: 300, decay: 0.06, gainScale: 0.95 },
    backgroundColor: '#160b1d',
    backgroundImage: 'url("/assets/dice-fields/lava.webp")',
    backgroundImageMobile: 'url("/assets/dice-fields/lava-mobile.webp")',
  },
  {
    id: 'dragon-lair',
    label: "Dragon's Lair",
    acoustics: { filterFreq: 2100, filterQ: 1.4, toneFreq: 380, decay: 0.045, gainScale: 1.05 },
    backgroundColor: '#1b100d',
    backgroundImage: 'url("/assets/dice-fields/dragon-lair.webp")',
    backgroundImageMobile: 'url("/assets/dice-fields/dragon-lair-mobile.webp")',
  },
  {
    id: 'wilderness',
    label: 'Wilderness',
    acoustics: { filterFreq: 1800, filterQ: 1.6, toneFreq: 340, decay: 0.05, gainScale: 1 },
    backgroundColor: '#3b3521',
    backgroundImage: 'url("/assets/dice-fields/wilderness.webp")',
    backgroundImageMobile: 'url("/assets/dice-fields/wilderness-mobile.webp")',
  },
] as const

export type TableFieldDefinition = (typeof TABLE_FIELD_DEFINITIONS)[number]

export type TableField = TableFieldDefinition['id']

export const TABLE_FIELDS: TableField[] = TABLE_FIELD_DEFINITIONS.map(({ id }) => id)

export const TABLE_FIELD_OPTIONS: ReadonlyArray<{ id: TableField; label: string }> =
  TABLE_FIELD_DEFINITIONS.map(({ id, label }) => ({ id, label }))

export const DEFAULT_TABLE_FIELD: TableField = 'plain'

export const getTableFieldDefinition = (id: TableField): TableFieldDefinition => {
  return TABLE_FIELD_DEFINITIONS.find((field) => field.id === id) ?? TABLE_FIELD_DEFINITIONS[0]
}
