import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../index'

const meta = {
  title: 'Buttons/Button',
  component: Button,
  args: { children: 'Продолжить' },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    isAnimated: { control: 'boolean', description: 'Включает пульсацию для любого варианта кнопки.' },
    decorator: {
      control: 'text',
      description: 'Необязательный декоративный символ или иконка; пустое значение скрывает декоратор.',
    },
    decoratorPosition: {
      control: 'inline-radio',
      options: ['before', 'after'],
    },
    width: {
      control: { type: 'number', min: 0 },
      description: 'Минимальная ширина в пикселях; кнопка расширяется под содержимое.',
    },
    height: {
      control: { type: 'number', min: 0 },
      description: 'Минимальная высота в пикселях; кнопка расширяется под содержимое.',
    },
  },
  parameters: {
    docs: { description: { component: 'Базовая кнопка с вариантами, размерами и состоянием загрузки.' } },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const AnimatedPrimary: Story = {
  args: { variant: 'primary', children: 'Новый персонаж', decorator: '+', isAnimated: true },
}
export const CustomSize: Story = { args: { width: 180, height: 56 } }
export const Loading: Story = { args: { loading: true } }
export const Disabled: Story = { args: { disabled: true } }
