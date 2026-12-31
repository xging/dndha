import type { Meta, StoryObj } from '@storybook/react-vite'
import { HpIndicator } from '../index'

const meta = {
  title: 'Character UI/HP Indicator',
  component: HpIndicator,
  args: { current: 38, max: 52 },
  parameters: {
    docs: { description: { component: 'Индикатор HP с семантикой progressbar и низким уровнем здоровья.' } },
  },
} satisfies Meta<typeof HpIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const LowHealth: Story = { args: { current: 8, max: 52 } }
