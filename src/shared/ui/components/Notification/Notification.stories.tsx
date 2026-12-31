import type { Meta, StoryObj } from '@storybook/react-vite'
import { Notification } from '../index'

const meta = {
  title: 'Notifications/Notification',
  component: Notification,
  args: { title: 'Сохранено', children: 'Изменения персонажа сохранены.' },
  argTypes: { variant: { control: 'select', options: ['info', 'success', 'warning', 'danger'] } },
  parameters: {
    docs: { description: { component: 'Статическое сообщение с подходящей live-region семантикой.' } },
  },
} satisfies Meta<typeof Notification>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Error: Story = { args: { variant: 'danger', title: 'Не удалось сохранить' } }
