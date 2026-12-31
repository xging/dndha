import type { Meta, StoryObj } from '@storybook/react-vite'
import { Loader } from '../index'

const meta = {
  title: 'Notifications/Loader',
  component: Loader,
  args: { label: 'Загружаем данные' },
  argTypes: { size: { control: 'select', options: ['sm', 'md', 'lg'] } },
  parameters: {
    docs: { description: { component: 'Индикатор ожидания с доступным текстовым статусом.' } },
  },
} satisfies Meta<typeof Loader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
