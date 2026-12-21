import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Obsidian stone, crimson accent, tarnished bronze trim.
export const skin2: UiSkinConfig = {
  id: 'skin-2',
  label: 'Skin 2',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: 'radial-gradient(ellipse at 50% 30%, #1d1012 0%, #0d0809 68%, #070405 100%)',
    surface: '#140c0d',
    surfaceElevated: '#211315',
    surfaceHover: 'rgb(217 72 59 / 12%)',
    surfaceActive: 'rgb(217 72 59 / 24%)',
    toggleBg: 'rgb(20 12 13 / 90%)',
    text: '#e8dcc8',
    muted: '#9e8478',
    accent: '#9b1c1c',
    accentStrong: '#e04f3e',
    accentSoft: 'rgb(155 28 28 / 26%)',
    accentText: '#f7e9d7',
    line: '#3d2220',
    lineStrong: '#6e3830',
    rollBg: 'linear-gradient(180deg, #ab2222 0%, #6b1111 100%)',
    rollHoverBg: 'linear-gradient(180deg, #c42b2b 0%, #821616 100%)',
    rollText: '#f7e9d7',
    rollBorder: '1px solid #b8734b',
    rollShadow: 'inset 0 1px 0 rgb(255 190 150 / 28%), 0 4px 16px rgb(130 16 16 / 45%)',
    dockBg: 'rgb(20 12 13 / 78%)',
    dockBlur: 'blur(16px) saturate(120%)',
    tileBg: 'rgb(255 255 255 / 3%)',
    shadowLift:
      '0 20px 50px rgb(0 0 0 / 80%), 0 2px 6px rgb(0 0 0 / 60%), inset 0 1px 0 rgb(184 115 75 / 22%)',
    panelShadow: '0 14px 36px rgb(0 0 0 / 75%), inset 0 0 0 1px rgb(184 115 75 / 18%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(32 8 8 / 38%) 0%, rgb(8 4 5 / 90%) 72%)',
    totalColor: '#f5d9b5',
    totalWeight: '700',
    totalShadow: '0 0 38px rgb(210 42 30 / 68%), 0 2px 6px rgb(0 0 0 / 90%)',
    error: '#f59e9e',
    font: '"Cinzel", Georgia, "Times New Roman", serif',
    radiusSm: '2px',
    radiusMd: '3px',
    radiusLg: '4px',
  },
}
