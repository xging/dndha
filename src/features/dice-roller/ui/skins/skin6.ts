import { ENGLISH_LABELS } from './defaultLabels'
import type { UiSkinConfig } from './skinTypes'

// Animated holographic neon skin: cyan -> violet -> magenta pulse on deep obsidian.
export const skin6: UiSkinConfig = {
  id: 'skin-6',
  label: 'Skin 6',
  labels: ENGLISH_LABELS,
  tokens: {
    bg: '#07080f',
    surface: '#101220',
    surfaceElevated: '#171a2e',
    surfaceHover: 'rgb(34 211 238 / 10%)',
    surfaceActive: 'rgb(168 85 247 / 20%)',
    toggleBg: 'rgb(16 18 32 / 88%)',
    text: '#f1f5ff',
    muted: '#94a3c8',
    accent: '#22d3ee',
    accentStrong: '#67e8f9',
    accentSoft: 'rgb(34 211 238 / 16%)',
    accentText: '#050811',
    line: 'rgb(148 163 200 / 22%)',
    lineStrong: 'rgb(103 232 249 / 40%)',
    rollBg: 'linear-gradient(120deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%)',
    rollHoverBg: 'linear-gradient(120deg, #22d3ee 0%, #a78bfa 50%, #f472b6 100%)',
    rollText: '#ffffff',
    rollBorder: '1px solid rgb(255 255 255 / 22%)',
    rollShadow: '0 8px 28px -6px rgb(139 92 246 / 65%), 0 0 18px rgb(34 211 238 / 35%)',
    dockBg: 'rgb(14 16 30 / 80%)',
    dockBlur: 'blur(20px) saturate(160%)',
    tileBg: 'linear-gradient(180deg, rgb(255 255 255 / 6%), rgb(255 255 255 / 2%))',
    shadowLift:
      '0 20px 52px rgb(0 0 0 / 68%), 0 0 28px rgb(34 211 238 / 14%), inset 0 1px 0 rgb(255 255 255 / 8%)',
    panelShadow: '0 14px 36px rgb(0 0 0 / 60%)',
    revealBg:
      'radial-gradient(ellipse at center, rgb(7 8 15 / 18%) 0%, rgb(7 8 15 / 88%) 72%)',
    totalColor: '#e0f2fe',
    totalWeight: '300',
    totalShadow: '0 0 32px rgb(34 211 238 / 70%), 0 0 60px rgb(168 85 247 / 45%)',
    error: '#fda4af',
    font: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    radiusSm: '8px',
    radiusMd: '12px',
    radiusLg: '16px',
  },
}
