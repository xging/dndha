import type { Meta, StoryObj } from '@storybook/react-vite'
import { CharacterStat } from '../index'

const meta = {
  title: 'Character UI/Character Stat',
  component: CharacterStat,
  args: { label: 'Сила', value: 16 },
  parameters: {
    docs: { description: { component: 'Пара подпись-значение для одной характеристики персонажа.' } },
  },
} satisfies Meta<typeof CharacterStat>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
