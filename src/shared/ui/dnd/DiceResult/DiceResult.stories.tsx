import type { Meta, StoryObj } from '@storybook/react-vite'
import { DiceResult } from '../index'

const meta = {
  title: 'Dice Roller/Dice Result',
  component: DiceResult,
  args: { notation: '2d6 + 3', results: [4, 5], total: 12 },
  parameters: {
    docs: { description: { component: 'Небольшое представление обозначения броска, отдельных результатов и суммы.' } },
  },
} satisfies Meta<typeof DiceResult>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const TotalOnly: Story = { args: { results: undefined } }
