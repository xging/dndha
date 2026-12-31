import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../index'

const meta = {
  title: 'Buttons/Button',
  component: Button,
  args: { children: 'Продолжить' },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
  parameters: {
    docs: { description: { component: 'Базовая кнопка с вариантами, размерами и состоянием загрузки.' } },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Loading: Story = { args: { loading: true } }
export const Disabled: Story = { args: { disabled: true } }
