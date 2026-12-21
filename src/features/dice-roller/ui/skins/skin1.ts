import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Dark violet-black with a glowing violet accent (matches the mockup).
export const skin1: UiSkinConfig = {
  id: 'skin-1',
  label: 'Skin 1',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: '#0c0a12',
    surface: '#16121f',
    surfaceElevated: '#1e1929',
    surfaceHover: 'rgb(255 255 255 / 7%)',
    surfaceActive: 'rgb(255 255 255 / 14%)',
    toggleBg: 'rgb(22 18 31 / 86%)',
    text: '#f3eefc',
    muted: '#a79cc0',
    accent: '#a55bff',
    accentStrong: '#c79bff',
    accentSoft: 'rgb(165 91 255 / 18%)',
    accentText: '#ffffff',
    line: '#2b2440',
    lineStrong: '#3d3459',
    rollBg: 'linear-gradient(135deg, #b872ff 0%, #7a3cf0 100%)',
    rollHoverBg: 'linear-gradient(135deg, #c98bff 0%, #8a4cff 100%)',
    rollText: '#ffffff',
    rollBorder: '1px solid rgb(255 255 255 / 14%)',
    rollShadow: '0 8px 26px -6px rgb(165 91 255 / 70%), inset 0 1px 0 rgb(255 255 255 / 20%)',
    dockBg: 'rgb(22 17 32 / 78%)',
    dockBlur: 'blur(18px) saturate(140%)',
    tileBg: 'linear-gradient(180deg, rgb(255 255 255 / 6%), rgb(255 255 255 / 2%))',
    shadowLift:
      '0 18px 48px rgb(0 0 0 / 60%), 0 0 0 1px rgb(165 91 255 / 12%), inset 0 1px 0 rgb(255 255 255 / 6%)',
    panelShadow: '0 10px 28px rgb(0 0 0 / 50%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(12 10 18 / 20%) 0%, rgb(12 10 18 / 84%) 72%)',
    totalColor: '#e9dcff',
    totalWeight: '300',
    totalShadow: '0 0 30px rgb(165 91 255 / 65%)',
    error: '#f0b8b8',
    font: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    radiusSm: '6px',
    radiusMd: '10px',
    radiusLg: '12px',
  },
}
