import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox } from '../index'

const meta = {
  title: 'Inputs/Checkbox',
  component: Checkbox,
  args: { label: 'Показывать в списке', defaultChecked: true },
  parameters: {
    docs: { description: { component: 'Флажок с видимой подписью и клавиатурным фокусом.' } },
  },
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
