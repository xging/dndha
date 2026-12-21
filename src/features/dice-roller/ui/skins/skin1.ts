import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Dark slate with violet accent.
export const skin1: UiSkinConfig = {
  id: 'skin-1',
  label: 'Skin 1',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: '#0e0e10',
    surface: '#18181b',
    surfaceElevated: '#222226',
    surfaceHover: 'rgb(255 255 255 / 7%)',
    surfaceActive: 'rgb(255 255 255 / 16%)',
    toggleBg: 'rgb(24 24 27 / 86%)',
    text: '#efeff1',
    muted: '#adadb8',
    accent: '#9147ff',
    accentStrong: '#a970ff',
    accentSoft: 'rgb(145 71 255 / 16%)',
    accentText: '#ffffff',
    line: '#2f2f35',
    lineStrong: '#3a3a42',
    rollBg: '#9147ff',
    rollHoverBg: '#a970ff',
    rollText: '#ffffff',
    rollBorder: '1px solid transparent',
    rollShadow: 'none',
    dockShadow: 'none',
    panelShadow: '0 10px 28px rgb(0 0 0 / 45%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(14 14 16 / 28%) 0%, rgb(14 14 16 / 84%) 72%)',
    totalColor: '#ffffff',
    totalWeight: '300',
    totalShadow: '0 0 40px rgb(145 71 255 / 42%)',
    error: '#f0b8b8',
    font: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    radiusSm: '6px',
    radiusMd: '10px',
    radiusLg: '12px',
  },
}
