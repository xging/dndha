import type { Meta, StoryObj } from '@storybook/react-vite'
import { Home } from './Home'

const meta = {
  title: 'App/Home',
  component: Home,
  args: { onCharacters: () => {}, onDice: () => {} },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Home>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
