import type { Meta, StoryObj } from '@storybook/react-vite'

const TokenGallery = () => (
  <div style={{ display: 'grid', gap: '1rem', maxWidth: '36rem' }}>
    <h2 style={{ margin: 0, fontFamily: 'var(--ds-font-display)' }}>Design Tokens</h2>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
      {[
        ['Page', '--ds-color-page'],
        ['Surface', '--ds-color-surface'],
        ['Accent', '--ds-color-accent'],
        ['Danger', '--ds-color-danger'],
        ['Success', '--ds-color-success'],
      ].map(([label, token]) => (
        <div key={token} style={{ display: 'grid', gap: '0.4rem', minWidth: '6rem' }}>
          <div
            style={{
              width: '4rem',
              height: '2.5rem',
              borderRadius: 'var(--ds-radius-md)',
              background: `var(${token})`,
              border: '1px solid var(--ds-color-border)',
            }}
          />
          <span>{label}</span>
          <code>{token}</code>
        </div>
      ))}
    </div>
  </div>
)

const RpgTokens = () => (
  <div className="ds-rpg" style={{ background: 'var(--rpg-page)', color: 'var(--rpg-text)', padding: '2rem' }}>
    <h2 style={{ fontFamily: 'var(--rpg-font-display)' }}>Dark Fantasy RPG</h2>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
      {[
        ['Фон', '--rpg-page'],
        ['Поверхность', '--rpg-surface'],
        ['Текст', '--rpg-text'],
        ['Приглушённый текст', '--rpg-muted'],
        ['Золото', '--rpg-gold'],
        ['Опасность', '--rpg-danger'],
      ].map(([label, token]) => (
        <div key={token}>
          <div style={{ width: '4rem', height: '2.5rem', background: `var(${token})`, border: '1px solid var(--rpg-border)' }} />
          <p>{label}<br /><code>{token}</code></p>
        </div>
      ))}
    </div>
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '0.5rem 1rem', fontFamily: 'var(--rpg-font-body)' }}>
      <dt>Типографика</dt><dd style={{ margin: 0 }}>Inter / Georgia, --rpg-text-sm, --rpg-text-md, --rpg-text-title</dd>
      <dt>Отступы</dt><dd style={{ margin: 0 }}>--rpg-space-1 … --rpg-space-5</dd>
      <dt>Рамки</dt><dd style={{ margin: 0 }}>--rpg-border, --rpg-border-width, --rpg-radius</dd>
      <dt>Тени и свечение</dt><dd style={{ margin: 0 }}>--rpg-shadow, --rpg-glow</dd>
      <dt>Градиенты</dt><dd style={{ margin: 0 }}>--rpg-gold-gradient, --rpg-health-gradient</dd>
      <dt>Прозрачность и слои</dt><dd style={{ margin: 0 }}>--rpg-disabled-opacity, --rpg-nav-z, --rpg-dialog-z</dd>
      <dt>Ширины</dt><dd style={{ margin: 0 }}>--rpg-breakpoint-tablet, --rpg-breakpoint-desktop</dd>
      <dt>Движение</dt><dd style={{ margin: 0 }}>--rpg-duration, --rpg-easing</dd>
    </dl>
  </div>
)

const meta = {
  title: 'Foundations/Design Tokens',
  component: TokenGallery,
  parameters: {
    docs: {
      description: {
        component: 'CSS variables for colors, typography, spacing, borders, shadows, radii, motion and icon sizes. Set data-theme="light" or "dark" to select a palette.',
      },
    },
  },
} satisfies Meta<typeof TokenGallery>

export default meta
type Story = StoryObj<typeof meta>

export const Palette: Story = {}
export const RpgPalette: Story = { render: () => <RpgTokens /> }
