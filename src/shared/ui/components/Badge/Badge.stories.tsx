import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../index'

const meta = {
  title: 'Foundations/Badge',
  component: Badge,
  args: { children: 'Редкий предмет' },
  argTypes: { variant: { control: 'select', options: ['neutral', 'accent', 'success', 'warning', 'danger'] } },
  parameters: {
    docs: { description: { component: 'Небольшая метка для статуса, категории или характеристики.' } },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Statuses: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <Badge>Обычный</Badge>
      <Badge variant="accent">Редкий</Badge>
      <Badge variant="success">Активен</Badge>
      <Badge variant="warning">Внимание</Badge>
      <Badge variant="danger">Опасность</Badge>
    </div>
  ),
}
export const CharacterLabels: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <Badge variant="accent">Уровень 3</Badge>
      <Badge>Волшебник</Badge>
      <Badge>Эльф</Badge>
      <Badge aria-label="Количество: 12">12</Badge>
    </div>
  ),
}
