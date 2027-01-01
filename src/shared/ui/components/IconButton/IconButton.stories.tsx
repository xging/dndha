import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Icon, IconButton } from '../index'

const meta = {
  title: 'Buttons/Icon Button',
  component: IconButton,
  args: { icon: '+', 'aria-label': 'Добавить' },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] },
    isAnimated: { control: 'boolean', description: 'Включает пульсацию.' },
    width: { control: { type: 'number', min: 0 }, description: 'Минимальная ширина в пикселях.' },
    height: { control: { type: 'number', min: 0 }, description: 'Минимальная высота в пикселях.' },
  },
  parameters: {
    docs: { description: { component: 'Компактная кнопка-иконка с обязательным доступным именем.' } },
  },
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const CustomSize: Story = { args: { width: 30, height: 30 } }
export const Disabled: Story = { args: { disabled: true } }
export const Edit: Story = { args: { icon: <Icon name="edit" />, variant: 'secondary', 'aria-label': 'Редактировать' } }
export const Delete: Story = { args: { icon: <Icon name="delete" />, variant: 'danger', 'aria-label': 'Delete' } }
export const Danger: Story = Delete
export const Hover: Story = {
  play: async ({ canvasElement }) => { await userEvent.hover(within(canvasElement).getByRole('button')) },
}
export const FocusVisible: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.tab()
    await expect(within(canvasElement).getByRole('button')).toHaveFocus()
  },
}
export const Pressed: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.pointer({ target: within(canvasElement).getByRole('button'), keys: '[MouseLeft>]' })
  },
}
