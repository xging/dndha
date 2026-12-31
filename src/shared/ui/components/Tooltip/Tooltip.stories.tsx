import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Tooltip } from '../index'

const meta = {
  title: 'Foundations/Tooltip',
  component: Tooltip,
  args: {
    content: 'Показывает дополнительную подсказку',
    children: <Button variant="secondary">Наведите или сфокусируйте</Button>,
  },
  argTypes: { children: { control: false } },
  parameters: {
    docs: { description: { component: 'Короткая подсказка, доступная при наведении и клавиатурном фокусе.' } },
  },
} satisfies Meta<typeof Tooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
