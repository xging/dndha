import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconButton } from '../index'

const meta = {
  title: 'Buttons/Icon Button',
  component: IconButton,
  args: { icon: '+', 'aria-label': 'Добавить' },
  argTypes: { variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] } },
  parameters: {
    docs: { description: { component: 'Компактная кнопка-иконка с обязательным доступным именем.' } },
  },
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
