import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Dark walnut, antique brass trim, burgundy action button.
export const skin4: UiSkinConfig = {
  id: 'skin-4',
  label: 'Skin 4',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: 'radial-gradient(ellipse at 50% 25%, #241914 0%, #140f0c 70%, #0c0907 100%)',
    surface: '#1a1310',
    surfaceElevated: '#271d17',
    surfaceHover: 'rgb(227 186 120 / 11%)',
    surfaceActive: 'rgb(227 186 120 / 22%)',
    toggleBg: 'rgb(26 19 16 / 90%)',
    text: '#f0e4d2',
    muted: '#aa967e',
    accent: '#b8894a',
    accentStrong: '#e3ba78',
    accentSoft: 'rgb(184 137 74 / 20%)',
    accentText: '#1a120b',
    line: '#4f3c2b',
    lineStrong: '#826341',
    rollBg: 'linear-gradient(180deg, #7d2834 0%, #4d151e 100%)',
    rollHoverBg: 'linear-gradient(180deg, #94313f 0%, #611b26 100%)',
    rollText: '#f7e4c2',
    rollBorder: '1px solid #c99b5b',
    rollShadow: 'inset 0 1px 0 rgb(247 228 194 / 28%), 0 4px 16px rgb(0 0 0 / 50%)',
    dockBg: 'rgb(26 19 16 / 76%)',
    dockBlur: 'blur(14px) saturate(120%)',
    tileBg: 'rgb(255 240 210 / 3%)',
    shadowLift:
      '0 18px 46px rgb(0 0 0 / 72%), 0 2px 6px rgb(0 0 0 / 50%), inset 0 1px 0 rgb(227 186 120 / 16%)',
    panelShadow: '0 14px 36px rgb(0 0 0 / 70%), inset 0 0 0 1px rgb(201 155 91 / 22%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(36 25 20 / 34%) 0%, rgb(12 9 7 / 88%) 72%)',
    totalColor: '#f5deb3',
    totalWeight: '700',
    totalShadow: '0 0 38px rgb(227 186 120 / 48%), 0 2px 6px rgb(0 0 0 / 85%)',
    error: '#f2a7a7',
    font: '"Cinzel", Georgia, "Times New Roman", serif',
    radiusSm: '3px',
    radiusMd: '5px',
    radiusLg: '6px',
  },
}
