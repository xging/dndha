import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from '../index'

const meta = {
  title: 'Inputs/Input',
  component: Input,
  args: { label: 'Имя персонажа', placeholder: 'Например, Элора' },
  parameters: {
    docs: { description: { component: 'Поле ввода с доступной подписью и отображением ошибки.' } },
  },
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Error: Story = { args: { error: 'Это поле обязательно' } }
export const Disabled: Story = { args: { disabled: true } }
