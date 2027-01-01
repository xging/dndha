import type { Meta, StoryObj } from '@storybook/react-vite'
import { RpgFrame } from './RpgFrame'

const meta = {
  title: 'RPG/Decorations/Frame',
  component: RpgFrame,
  args: { children: 'Содержимое рамки' },
  parameters: {
    docs: { description: { component: 'Тонкая градиентная граница использует цвета текущей темы и сохраняет скруглённые углы.' } },
  },
  argTypes: {
    variant: { control: 'radio', options: ['card', 'navigation'], description: 'Вариант поверхности.' },
    children: { description: 'Содержимое внутри рамки.' },
    className: { description: 'Дополнительный класс контейнера.' },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20 }}><Story /></div>],
} satisfies Meta<typeof RpgFrame>

export default meta
type Story = StoryObj<typeof meta>
export const Card: Story = {}
export const Navigation: Story = { args: { variant: 'navigation' } }
export const LongContent: Story = {
  args: { children: 'Длинное содержимое не должно обрезаться. '.repeat(30) },
}
export const Small: Story = { render: (args) => <div style={{ width: 160 }}><RpgFrame {...args} /></div> }
export const Medium: Story = { render: (args) => <div style={{ width: 320 }}><RpgFrame {...args} /></div> }
export const Large: Story = { render: (args) => <div style={{ maxWidth: 800 }}><RpgFrame {...args} /></div> }
export const DynamicContent: Story = LongContent
export const GradientBorders: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <RpgFrame>Карточка персонажа</RpgFrame>
      <RpgFrame variant="navigation">Нижняя навигация</RpgFrame>
    </div>
  ),
}
