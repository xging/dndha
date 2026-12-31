import type { Meta, StoryObj } from '@storybook/react-vite'
import { SpellCard } from '../index'

const meta = {
  title: 'Spells & Abilities/Spell Card',
  component: SpellCard,
  args: {
    name: 'Лечащее слово',
    level: 1,
    school: 'Воплощение',
    description: 'Существо восстанавливает хиты и может продолжить бой.',
  },
  parameters: {
    docs: { description: { component: 'Компактное представление заклинания с уровнем и школой.' } },
  },
} satisfies Meta<typeof SpellCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Cantrip: Story = { args: { level: 0 } }
