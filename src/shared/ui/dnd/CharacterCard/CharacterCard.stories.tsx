import type { Meta, StoryObj } from '@storybook/react-vite'
import { CharacterCard } from '../index'

const meta = {
  title: 'Character UI/Character Card',
  component: CharacterCard,
  args: { name: 'Элора Виндфолл', className: 'Следопыт', level: 5, hitPoints: 38, armorClass: 16 },
  parameters: {
    docs: { description: { component: 'Демонстрационная карточка персонажа, собранная из Card, Badge и CharacterStat.' } },
  },
} satisfies Meta<typeof CharacterCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
