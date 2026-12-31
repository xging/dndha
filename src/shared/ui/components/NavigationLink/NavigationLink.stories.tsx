import type { Meta, StoryObj } from '@storybook/react-vite'
import { NavigationLink } from '../index'

const meta = {
  title: 'Navigation/Navigation Link',
  component: NavigationLink,
  args: { href: '#characters', children: 'Персонажи' },
  parameters: {
    docs: { description: { component: 'Ссылка навигации с явным обозначением текущего раздела.' } },
  },
} satisfies Meta<typeof NavigationLink>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Current: Story = { args: { current: true } }
