import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Light monochrome: paper background, ink black accent, hairline borders.
export const skin5: UiSkinConfig = {
  id: 'skin-5',
  label: 'Skin 5',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: '#f7f7f5',
    surface: '#ffffff',
    surfaceElevated: '#f0f0ed',
    surfaceHover: 'rgb(20 20 19 / 6%)',
    surfaceActive: 'rgb(20 20 19 / 13%)',
    toggleBg: 'rgb(255 255 255 / 92%)',
    text: '#141413',
    muted: '#6c6c68',
    accent: '#141413',
    accentStrong: '#383834',
    accentSoft: 'rgb(20 20 19 / 8%)',
    accentText: '#ffffff',
    line: '#e2e2dc',
    lineStrong: '#c7c7c0',
    rollBg: '#141413',
    rollHoverBg: '#2f2f2c',
    rollText: '#ffffff',
    rollBorder: '1px solid transparent',
    rollShadow: 'none',
    dockShadow: 'none',
    panelShadow: '0 8px 24px rgb(0 0 0 / 8%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(247 247 245 / 72%) 0%, rgb(247 247 245 / 95%) 72%)',
    totalColor: '#141413',
    totalWeight: '300',
    totalShadow: 'none',
    error: '#b91c1c',
    font: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    radiusSm: '4px',
    radiusMd: '8px',
    radiusLg: '10px',
  },
}
