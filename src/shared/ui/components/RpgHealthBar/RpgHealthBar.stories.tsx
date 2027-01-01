import type { Meta, StoryObj } from '@storybook/react-vite'
import { RpgHealthBar } from './RpgHealthBar'

const meta = {
  title: 'RPG/Indicators/Health Bar',
  component: RpgHealthBar,
  args: { label: 'HP', current: 8, max: 8, temporaryLabel: 'Временные HP' },
  argTypes: {
    label: { description: 'Локализованное название показателя.' },
    labelVariant: { description: 'Показывать название текстом или заменить его иконкой сердца.' },
    compact: { description: 'Компактно показывать временные HP, сохраняя их полную подпись для доступности.' },
    current: { description: 'Текущее значение; null означает, что оно не задано.' },
    max: { description: 'Максимальное значение; null означает, что оно не задано.' },
    temporary: { description: 'Дополнительные временные HP.' },
    temporaryLabel: { description: 'Локализованная подпись временных HP.' },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20 }}><Story /></div>],
} satisfies Meta<typeof RpgHealthBar>

export default meta
type Story = StoryObj<typeof meta>
export const Full: Story = {}
export const HeartLabel: Story = { args: { labelVariant: 'heart' } }
export const Damaged: Story = { args: { current: 5 } }
export const Critical: Story = { args: { current: 1 } }
export const Zero: Story = { args: { current: 0 } }
export const Unconfigured: Story = { args: { current: null, max: null } }
export const Temporary: Story = { args: { current: 5, max: 12, temporary: 4, temporaryLabel: 'Temporary HP' } }
export const CompactTemporary: Story = { args: { labelVariant: 'heart', compact: true, current: 5, max: 12, temporary: 4, temporaryLabel: 'Temporary HP' } }
export const ZeroMaximum: Story = { args: { current: 0, max: 0 } }
