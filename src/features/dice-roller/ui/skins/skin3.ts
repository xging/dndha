import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Deep midnight slate with burnished gold trim and crimson action button.
export const skin3: UiSkinConfig = {
  id: 'skin-3',
  label: 'Skin 3',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: 'radial-gradient(ellipse at 50% 25%, #16233b 0%, #0c1321 68%, #070b14 100%)',
    surface: '#101829',
    surfaceElevated: '#1a2640',
    surfaceHover: 'rgb(200 155 60 / 12%)',
    surfaceActive: 'rgb(200 155 60 / 24%)',
    toggleBg: 'rgb(16 24 41 / 90%)',
    text: '#f5e6c4',
    muted: '#99aac7',
    accent: '#c89b3c',
    accentStrong: '#ffd36b',
    accentSoft: 'rgb(200 155 60 / 20%)',
    accentText: '#171005',
    line: '#5c4a24',
    lineStrong: '#947634',
    rollBg: 'linear-gradient(180deg, #992121 0%, #611111 100%)',
    rollHoverBg: 'linear-gradient(180deg, #b32929 0%, #781717 100%)',
    rollText: '#ffe6a3',
    rollBorder: '1px solid #d4a64a',
    rollShadow: 'inset 0 1px 0 rgb(255 230 163 / 35%), 0 4px 16px rgb(0 0 0 / 50%)',
    dockBg: 'rgb(16 24 41 / 74%)',
    dockBlur: 'blur(18px) saturate(130%)',
    tileBg: 'rgb(255 255 255 / 3%)',
    shadowLift:
      '0 20px 50px rgb(0 0 0 / 70%), 0 2px 6px rgb(0 0 0 / 50%), inset 0 1px 0 rgb(255 226 150 / 14%)',
    panelShadow: '0 14px 36px rgb(0 0 0 / 68%), inset 0 0 0 1px rgb(212 166 74 / 24%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(18 30 56 / 34%) 0%, rgb(7 11 20 / 88%) 72%)',
    totalColor: '#ffd978',
    totalWeight: '700',
    totalShadow: '0 0 36px rgb(212 166 74 / 55%), 0 2px 6px rgb(0 0 0 / 85%)',
    error: '#f5a8a8',
    font: '"Cinzel", Georgia, "Times New Roman", serif',
    radiusSm: '4px',
    radiusMd: '6px',
    radiusLg: '6px',
  },
}
