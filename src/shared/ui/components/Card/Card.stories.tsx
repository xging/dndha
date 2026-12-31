import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from '../index'

const meta = {
  title: 'Cards/Card',
  component: Card,
  args: { children: 'Содержимое карточки' },
  argTypes: { variant: { control: 'select', options: ['default', 'outlined'] } },
  parameters: {
    docs: { description: { component: 'Поверхность для группировки содержимого без предметной логики.' } },
  },
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Outlined: Story = { args: { variant: 'outlined' } }
