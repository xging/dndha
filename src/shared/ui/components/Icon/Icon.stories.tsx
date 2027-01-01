import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from '../index'

const meta = {
  title: 'Foundations/Icon',
  component: Icon,
  args: { name: 'plus', size: 'md' },
  argTypes: {
    name: { control: 'select', options: ['check', 'chevronDown', 'close', 'plus', 'search', 'home', 'characters', 'dice', 'book', 'people', 'star', 'edit', 'duplicate', 'delete', 'open', 'heart', 'settings'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
  parameters: {
    docs: { description: { component: 'Небольшой набор inline SVG-иконок, использующих единые размеры и цвет текущего текста.' } },
  },
} satisfies Meta<typeof Icon>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const AccessibleLabel: Story = { args: { name: 'search', label: 'Поиск' } }
