export type ThemeTokens = {
  bg: string
  surface: string
  surfaceElevated: string
  surfaceHover?: string
  surfaceActive?: string
  toggleBg?: string
  text: string
  muted: string
  accent: string
  accentStrong: string
  accentSoft?: string
  accentText: string
  line: string
  lineStrong?: string
  rollBg?: string
  rollHoverBg?: string
  rollText?: string
  rollBorder?: string
  rollShadow?: string
  dockBg?: string
  dockBlur?: string
  tileBg?: string
  shadowLift?: string
  panelShadow?: string
  revealBg?: string
  totalColor?: string
  totalWeight?: string
  totalShadow?: string
  error: string
  font: string
  radiusSm?: string
  radiusMd?: string
  radiusLg?: string
}

export type ThemeAssets = {
  mobileBackground?: string
  desktopBackground?: string
  header?: string
  crest?: string
  divider?: string
  portrait?: string
  portraitScale?: number
  portraitPosition?: string
  classBanners?: Readonly<Record<string, string>>
  classCardBackgrounds?: Readonly<Record<string, string>>
}

export type ThemeDefinition = {
  id: string
  label: string
  colorScheme: 'dark' | 'light'
  tokens: ThemeTokens
  decorations?: 'fantasy' | 'none'
  classicSurface?: boolean
  assets?: ThemeAssets
  effects?: {
    backgroundShade?: string
    headerShade?: string
  }
}
