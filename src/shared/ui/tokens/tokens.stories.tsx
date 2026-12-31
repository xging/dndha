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
